/*
 * Topic shape:
 *  id, cat, icon, title, tagline, problem, demos: [ids], tryIt: [], body: [{ h, p: [], list?, code?: [{ t, src }], tip?, trap? }],
 *  terms: [{ t, d }], use: [], watch: [], interview?: [{ q, a }], quiz: [{ q, options, answer, why }]
 * Inline formatting: **bold**, `code`, *italic*.
 */

export const CORE1 = [
  /* =============================================================== 1 */
  {
    id: 'engine', cat: 'foundations', icon: '⚙️', title: 'How JavaScript runs',
    tagline: 'One thread, one call stack, one thing at a time.',
    problem: 'Most "weird JavaScript" (hoisting, closures, async ordering, `this`) is just a side effect of how the engine runs your code. Learn the machine once and the quirks stop being surprising.',
    demos: ['stack'],
    tryIt: ['Press **Play** and watch frames pushed on and popped off the call stack.', 'Notice that `square(3)` only starts after `square(2)` has completely finished.', 'Step back and forth to see when `total` changes from uninitialised to 13.'],
    body: [
      {
        h: 'The engine, the runtime and the single thread',
        p: [
          'JavaScript is a **single-threaded, interpreted/JIT-compiled language**. An *engine* (V8 in Chrome and Node, SpiderMonkey in Firefox, JavaScriptCore in Safari) parses your source, compiles hot code to machine code and runs it. Around the engine sits the *runtime*: the browser (DOM, `fetch`, timers) or Node.js (file system, network, timers).',
          '"Single-threaded" means your JavaScript runs on **one call stack**: only one function executes at any moment. That is why a heavy `for` loop freezes a web page: the thread is busy, so it cannot paint or respond to clicks.',
        ],
      },
      {
        h: 'Execution contexts: the box every piece of code runs in',
        p: [
          'Whenever code runs, the engine creates an **execution context**: a record holding the variables in scope, the value of `this`, and a link to the outer scope. There are three kinds: the **global** context (created once, when the script starts), a **function** context (created on every call) and an **eval** context (ignore it).',
          'Each context is built in two phases. **Creation:** variables and functions are registered in memory (this is hoisting, covered in the next lesson). **Execution:** code runs line by line and assignments actually happen.',
        ],
      },
      {
        h: 'The call stack',
        p: ['The call stack is a **LIFO stack** (last in, first out) of execution contexts. Calling a function pushes a frame; returning pops it. The currently running function is always on top.'],
        code: [{ t: 'Reading a stack trace', src: `function a() { b(); }\nfunction b() { c(); }\nfunction c() { throw new Error('boom'); }\na();\n\n// Error: boom\n//     at c (app.js:3)\n//     at b (app.js:2)\n//     at a (app.js:1)\n//     at app.js:4      <- the stack, top first` }],
        tip: 'A stack trace is literally a printout of the call stack at the moment the error was created. Read it from the top: that is where it happened.',
        trap: 'Recursion without a stopping condition fills the stack until the engine throws `RangeError: Maximum call stack size exceeded` (a stack overflow).',
      },
      {
        h: 'Blocking vs non-blocking',
        p: ['Because there is one stack, a slow synchronous task blocks everything. The browser and Node solve this by moving waiting work (timers, network, disk) **outside** the stack and calling you back when it finishes. That mechanism, the *event loop*, gets its own lesson, and it is the key to callbacks, promises and `async/await`.'],
        code: [{ t: 'A blocked thread', src: `console.log('start');\nconst end = Date.now() + 3000;\nwhile (Date.now() < end) {}   // spins for 3 s: no clicks, no timers, no paint\nconsole.log('done');` }],
      },
    ],
    terms: [{ t: 'Engine', d: 'Parses and runs JS (V8, SpiderMonkey, JavaScriptCore).' }, { t: 'Execution context', d: 'The environment for one run of code: variables, `this`, outer scope link.' }, { t: 'Call stack', d: 'LIFO list of active function calls. One thread = one stack.' }, { t: 'JIT', d: 'Just-in-time compilation: hot code is turned into fast machine code while running.' }],
    use: ['Reading stack traces and debugging "who called this?"', 'Explaining why long loops freeze a page.'],
    watch: ['Never do heavy CPU work on the main thread: use Web Workers or chunk it.', 'Deep recursion can overflow the stack: prefer loops for large inputs.'],
    interview: [{ q: 'Is JavaScript single-threaded? Then how does it do async work?', a: 'The JS code runs on one thread, but the runtime (browser/Node) performs timers, network and I/O outside it and queues callbacks. The event loop feeds those callbacks back onto the single stack when it is empty.' }],
    quiz: [{ q: 'A function calls itself forever with no stop condition. What happens?', options: ['It runs forever quietly', 'The stack overflows: RangeError: Maximum call stack size exceeded', 'JS automatically stops after 1000 calls', 'The garbage collector removes the frames'], answer: 1, why: 'Every call pushes a frame. The stack has a limited size, so infinite recursion ends in a RangeError.' }],
  },

  /* =============================================================== 2 */
  {
    id: 'types', cat: 'foundations', icon: '🧬', title: 'Variables, types & coercion',
    tagline: 'var, let, const, primitives vs references, and why `[] + {}` is a thing.',
    problem: 'Half of JavaScript bugs come from not knowing whether you hold a *value* or a *reference*, or from silent type coercion. Both are simple once you see the rules.',
    demos: ['coercion'],
    tryIt: ['Pick `0` and `""`: `==` says true but `===` says false.', 'Compare `NaN` with `NaN`. Which comparison finally says true?', 'Pick `[]` and `{}` and look at `a + b`.'],
    body: [
      {
        h: 'Declaring variables: var, let, const',
        p: ['Use `const` by default, `let` when you must reassign, and avoid `var`.'],
        list: ['**`var`**: function-scoped, hoisted and initialised to `undefined`, can be redeclared. The source of many old bugs.', '**`let`**: block-scoped (`{ }`), cannot be redeclared, lives in the Temporal Dead Zone until its line runs.', '**`const`**: like `let` but the *binding* cannot be reassigned. The value it points to **can still change** if it is an object or array.'],
        code: [{ t: 'const protects the binding, not the value', src: `const user = { name: 'Asha' };\nuser.name = 'Ben';        // ✅ allowed: we mutated the object\nuser = { name: 'Cara' };  // ❌ TypeError: Assignment to constant variable\n\nconst nums = [1, 2];\nnums.push(3);             // ✅ allowed\n\nObject.freeze(user);      // now properties can't change either (shallow!)` }],
      },
      {
        h: 'The 8 data types',
        p: ['JavaScript has **7 primitive types** and **one object type**. Primitives are immutable single values; everything else (arrays, functions, dates, maps…) is an object.'],
        list: ['**string**, **number** (64-bit float: all numbers, including `NaN` and `Infinity`), **boolean**, **undefined** (not assigned), **null** (intentionally empty), **symbol** (unique key), **bigint** (arbitrary size integers: `10n`).', '**object**: everything else.'],
        code: [{ t: 'typeof, and its famous bug', src: `typeof 42            // "number"\ntypeof 'hi'          // "string"\ntypeof undefined     // "undefined"\ntypeof null          // "object"   ← a 1995 bug, kept for compatibility\ntypeof []            // "object"   → use Array.isArray(x)\ntypeof function(){}  // "function"\n\n0.1 + 0.2           // 0.30000000000000004  (binary floating point)\nNumber.MAX_SAFE_INTEGER // 9007199254740991 → use BigInt beyond this` }],
        trap: '`0.1 + 0.2 !== 0.3` is not a JavaScript bug: it is how IEEE-754 floats work in every language. Compare with a tolerance, or work in integer cents.',
      },
      {
        h: 'Value vs reference',
        p: ['Assigning a **primitive copies the value**. Assigning an **object copies the reference** (the address), so both variables point to the same thing.'],
        code: [{ t: 'Copy vs share', src: `let a = 1;\nlet b = a;\nb = 2;\nconsole.log(a);          // 1  (b was a copy)\n\nconst p = { x: 1 };\nconst q = p;             // q points at the SAME object\nq.x = 99;\nconsole.log(p.x);        // 99\n\n// Real copies:\nconst shallow = { ...p };              // one level deep\nconst deep = structuredClone(p);       // fully independent (built-in)\n\n// Objects are compared by reference, not content:\n({ a: 1 }) === ({ a: 1 })  // false` }],
        tip: 'Spread (`{...obj}`, `[...arr]`) and `Object.assign` make **shallow** copies: nested objects are still shared. Use `structuredClone()` for a deep copy.',
      },
      {
        h: 'Type coercion: == vs ===',
        p: ['JavaScript will convert types automatically when you mix them. `===` (strict equality) never converts; `==` (loose equality) follows a long rulebook. Use `===` always, with the sole common exception `x == null`, which matches both `null` and `undefined`.'],
        code: [{ t: 'Coercion in action', src: `'5' + 1;       // "51"   + with a string concatenates\n'5' - 1;       // 4      other operators convert to numbers\n'5' * '2';     // 10\ntrue + 1;      // 2\n[] + {};       // "[object Object]"\n0 == '';       // true  (surprise)\nnull == undefined;  // true\nnull === undefined; // false\nNaN === NaN;   // false (use Number.isNaN or Object.is)\n\n// Falsy values — everything else is truthy:\n// false, 0, -0, 0n, '', null, undefined, NaN\nBoolean('0')   // true   (non-empty string)\nBoolean([])    // true   (arrays/objects are always truthy)` }],
      },
      {
        h: 'Template literals & converting explicitly',
        p: ['Be explicit instead of relying on coercion.'],
        code: [{ t: 'Explicit conversion', src: `Number('42')         // 42\nNumber('')           // 0\nNumber('abc')        // NaN\nparseInt('42px')     // 42   (stops at the first non-digit)\nparseFloat('3.14abc')// 3.14\nString(123)          // "123"\n(255).toString(16)   // "ff"\nBoolean(x)  // or !!x\n\nconst name = 'Asha';\nconsole.log(\`Hello \${name}, 2+2=\${2 + 2}\`);  // template literal` }],
      },
    ],
    terms: [{ t: 'Primitive', d: 'Immutable single value copied by value: string, number, boolean, undefined, null, symbol, bigint.' }, { t: 'Reference', d: 'An address pointing to an object; copies share the same object.' }, { t: 'Coercion', d: 'Automatic type conversion, e.g. "5" - 1 → 4.' }, { t: 'Falsy', d: 'false, 0, -0, 0n, "", null, undefined, NaN.' }, { t: 'NaN', d: '"Not a Number": the only value not equal to itself.' }],
    use: ['`const` for everything that is not reassigned, `let` for counters/accumulators.', '`structuredClone` when you need an independent deep copy.'],
    watch: ['Using `||` for defaults when `0` or `""` are valid: use `??`.', '`typeof null === "object"`: check `x === null` explicitly.', 'Mutating an object that other code also references.'],
    interview: [{ q: 'What is the difference between null and undefined?', a: '`undefined` means "no value has been assigned" (the language default); `null` means "intentionally no value" (set by a developer). `typeof` gives "undefined" and "object" respectively, and `null == undefined` is true while `null === undefined` is false.' }, { q: 'Does const make an object immutable?', a: 'No. const stops reassignment of the variable. The object can still be mutated unless you Object.freeze it (shallowly).' }],
    quiz: [
      { q: 'const list = [1, 2]; list.push(3); What happens?', options: ['TypeError: assignment to constant variable', 'It works: list is now [1, 2, 3]', 'list stays [1, 2]', 'SyntaxError'], answer: 1, why: 'const only prevents reassigning `list`. The array itself is mutable.' },
      { q: 'What does `"5" - 2 + "1"` evaluate to?', options: ['"31"', '4', '"521"', 'NaN'], answer: 0, why: '"5" - 2 = 3 (minus converts to numbers), then 3 + "1" concatenates because one side is a string: "31".' },
    ],
  },

  /* =============================================================== 3 */
  {
    id: 'hoisting', cat: 'foundations', icon: '🎈', title: 'Hoisting & the Temporal Dead Zone',
    tagline: 'Declarations are lifted to the top. Assignments are not.',
    problem: 'Why does `console.log(a)` print `undefined` instead of crashing, why can you call a function before it is written, and why does `let` throw a strange "Cannot access before initialization" error?',
    demos: ['hoist'],
    tryIt: ['Play the animation and watch the **creation phase** fill memory *before* any line runs.', 'Notice `a` is `undefined`, `greet` is a full function and `b` is a ⛔ TDZ.', 'Step to the end to see exactly where the ReferenceError comes from.'],
    body: [
      {
        h: 'What hoisting really is',
        p: [
          'Hoisting is **not** code physically moving. It is a side effect of the two-phase execution context: during the **creation phase** the engine scans the scope and registers every declaration *before* executing anything. By the time line 1 runs, JavaScript already "knows" all the names in the scope.',
          'What each kind of declaration gets during creation is what differs, and that difference is the whole topic.',
        ],
      },
      {
        h: 'The four behaviours',
        list: ['**`function foo() {}` declarations**: fully hoisted (name *and* body). Callable anywhere in the scope.', '**`var`**: the *name* is hoisted and initialised to `undefined`. The assignment stays where you wrote it.', '**`let` / `const` / `class`**: the name is hoisted but **uninitialised**. Touching it before its line throws a `ReferenceError`. The time between scope start and the declaration is the **Temporal Dead Zone**.', '**Function expressions** (`const f = function(){}` or arrow functions): behave like the variable that holds them: `var` → `undefined` (calling it gives `TypeError: f is not a function`), `let/const` → TDZ.'],
        code: [
          { t: 'Function declaration vs expression', src: `sayHi();            // ✅ "hi": declaration fully hoisted\nfunction sayHi() { console.log('hi'); }\n\nsayBye();           // ❌ TypeError: sayBye is not a function\nvar sayBye = function () { console.log('bye'); };\n// (var sayBye is undefined at that moment, and you can't call undefined)\n\nsayYo();            // ❌ ReferenceError: Cannot access 'sayYo' before initialization\nconst sayYo = () => console.log('yo');` },
          { t: 'The TDZ is real even when an outer variable exists', src: `let x = 'outer';\n{\n  console.log(x);   // ❌ ReferenceError, not "outer"!\n  let x = 'inner';  // this x shadows from the START of the block\n}` },
        ],
      },
      {
        h: 'Why the TDZ exists',
        p: ['`var`\'s silent `undefined` hid bugs: you could use a variable before giving it a value and get no error. The TDZ turns that mistake into a loud, immediate error. It applies to `let`, `const`, `class` and default-parameter expressions.'],
        code: [{ t: 'typeof is not safe in the TDZ', src: `typeof notDeclaredAnywhere;   // "undefined" (no error for unknown names)\ntypeof inTdz;                 // ❌ ReferenceError\nlet inTdz = 1;` }],
      },
      {
        h: 'Practical rules',
        list: ['Declare variables at the top of their scope and **initialise on declaration**.', 'Use `const`/`let`, never `var`: you get block scope and the TDZ for free.', 'Put function declarations anywhere you like (many people put helpers at the bottom for readability). Classes and arrow functions must be defined *before* use.'],
        tip: 'In an interview, say: "Declarations are processed in the creation phase. var is initialised to undefined, function declarations are fully initialised, and let/const exist but are in the TDZ until their line executes."',
      },
    ],
    terms: [{ t: 'Creation phase', d: 'Before running, the engine registers all declarations in scope.' }, { t: 'Hoisting', d: 'The visible effect of the creation phase: names can be used before their line.' }, { t: 'TDZ', d: 'Period from scope start until a let/const/class line runs, during which access throws.' }],
    use: ['Helper function declarations placed below the main logic.'],
    watch: ['`var` + hoisting hides bugs: you get `undefined`, not an error.', 'Calling an arrow function or function expression before its definition fails.', 'A `let` in a block shadows the outer variable from the top of the block.'],
    interview: [{ q: 'Are let and const hoisted?', a: 'Yes: the binding is created at the start of the scope, but it is not initialised, so accessing it before the declaration throws a ReferenceError (the Temporal Dead Zone). They are hoisted but not usable.' }],
    quiz: [
      { q: 'What does this log?\n\nconsole.log(typeof foo);\nvar foo = function () {};', options: ['"function"', '"undefined"', 'ReferenceError', 'TypeError'], answer: 1, why: '`var foo` is hoisted and set to undefined. The function is only assigned later, so typeof gives "undefined".' },
      { q: 'Which declaration can be called BEFORE the line where it is written?', options: ['const fn = () => {}', 'function fn() {}', 'let fn = function () {}', 'class Fn {}'], answer: 1, why: 'Only function declarations are hoisted along with their body.' },
    ],
  },

  /* =============================================================== 4 */
  {
    id: 'closures', cat: 'foundations', icon: '🎒', title: 'Scope & closures',
    tagline: 'Functions that remember where they were born.',
    problem: 'How can a function use a variable from a function that has already finished? Closures power callbacks, modules, private state, memoisation, React hooks… and they cause the most famous loop bug in JS.',
    demos: ['closure', 'looplab'],
    tryIt: ['Watch the `count` survive in the "backpack" after `makeCounter()` returns.', 'Notice two counters have two *independent* backpacks.', 'In the loop lab, switch between `var`, `let` and the IIFE fix.'],
    body: [
      {
        h: 'Scope: where can I see this name?',
        p: ['**Scope** decides which variables are visible where. JavaScript uses **lexical (static) scope**: visibility is determined by where code is *written*, not where it is called from.'],
        list: ['**Global scope**: visible everywhere.', '**Function scope**: variables declared inside a function (`var`, `let`, `const`).', '**Block scope**: `let`/`const`/`class` inside `{ }` (if, for, while, bare blocks).', '**Module scope**: top-level of an ES module is private to that file.'],
        code: [{ t: 'The scope chain', src: `const level = 'global';\nfunction outer() {\n  const level2 = 'outer';\n  function inner() {\n    const level3 = 'inner';\n    // lookup order: inner → outer → global → ReferenceError\n    console.log(level3, level2, level);\n  }\n  inner();\n}\nouter();\n// console.log(level3);  // ❌ ReferenceError: not visible out here` }],
      },
      {
        h: 'What is a closure?',
        p: ['A **closure** is a function bundled together with a reference to the variables from the scope where it was created. Every function in JavaScript is a closure. The interesting case is when the inner function **outlives** the outer one: the variables stay alive on the heap as long as something can still reach them.', 'Think of it as a **backpack** the function carries: whatever it needed from its birthplace is inside.'],
        code: [{ t: 'Private state with a closure', src: `function createBank(initial) {\n  let balance = initial;                 // private: no outside access\n  return {\n    deposit(n)  { balance += n; return balance; },\n    withdraw(n) {\n      if (n > balance) throw new Error('Insufficient funds');\n      balance -= n; return balance;\n    },\n    get balance() { return balance; },\n  };\n}\nconst acct = createBank(100);\nacct.deposit(50);          // 150\nconsole.log(acct.balance); // 150\nconsole.log(acct.bal);     // undefined: the real variable is unreachable from outside` }],
      },
      {
        h: 'Where closures are used every day',
        list: ['**Callbacks & event handlers** remember the data around them.', '**Data privacy** (module pattern): hide state, expose only functions.', '**Function factories**: `makeMultiplier(3)` returns a function with 3 baked in.', '**Memoisation / once / debounce**: remember earlier results or timers.', '**React hooks**: `useState` setters and `useEffect` callbacks close over render-time values (the origin of "stale closure" bugs).'],
        code: [{ t: 'Factory + memoise', src: `const multiplier = (n) => (x) => x * n;\nconst triple = multiplier(3);\ntriple(5); // 15\n\nfunction memoize(fn) {\n  const cache = new Map();                // lives in the closure\n  return (arg) => {\n    if (!cache.has(arg)) cache.set(arg, fn(arg));\n    return cache.get(arg);\n  };\n}\nconst slowSquare = (n) => { for (let i = 0; i < 1e8; i++); return n * n; };\nconst fast = memoize(slowSquare);\nfast(9);  // slow the first time\nfast(9);  // instant: served from the closed-over cache` }],
      },
      {
        h: 'The classic loop bug',
        p: ['With `var` there is **one** `i` for the whole loop, shared by every callback. By the time the callbacks run, the loop has ended and `i` is the final value. `let` creates a fresh binding per iteration, so each callback closes over its own `i`.'],
        code: [{ t: 'Three fixes', src: `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3\n\nfor (let i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 0 1 2  ✅ best\n\nfor (var i = 0; i < 3; i++) {                                  // 0 1 2 (old school)\n  ((j) => setTimeout(() => console.log(j)))(i);\n}` }],
      },
      {
        h: 'Closures and memory',
        p: ['Closed-over variables cannot be garbage-collected while the closure is reachable. Usually harmless, but a long-lived listener that closes over a huge array keeps it alive: a classic memory leak. Remove listeners (`removeEventListener`, `AbortController`) and drop references you no longer need.'],
      },
    ],
    terms: [{ t: 'Lexical scope', d: 'Variable visibility is fixed by where code is written.' }, { t: 'Scope chain', d: 'The ordered list of scopes JS searches, inner to outer.' }, { t: 'Closure', d: 'A function plus the variables of its birthplace scope.' }, { t: 'IIFE', d: 'Immediately-invoked function expression: `(() => {...})()`, used to create a private scope.' }, { t: 'Shadowing', d: 'An inner variable with the same name hides the outer one.' }],
    use: ['Private state and module-style encapsulation.', 'Function factories, currying, memoisation, debounce.'],
    watch: ['`var` in loops with async callbacks.', 'Closures that capture large objects in long-lived listeners (leaks).', 'Stale values captured in React effects/timers.'],
    interview: [{ q: 'Explain closures with an example.', a: 'A closure is a function that retains access to variables from its lexical scope even after that scope has finished. E.g. `makeCounter` returns a function that increments a `count` declared in makeCounter: each call to makeCounter creates a new independent `count`.' }, { q: 'Why does the var loop print 3,3,3?', a: 'var is function scoped: all callbacks share one `i`, which is 3 when the timers run. `let` makes a new binding per iteration.' }],
    quiz: [
      { q: 'What does this log?\n\nfunction make() { let n = 0; return () => ++n; }\nconst a = make(), b = make();\na(); a();\nconsole.log(b());', options: ['3', '1', '0', '2'], answer: 1, why: 'Each call to make() creates its own `n`. a and b do not share state, so b() returns 1.' },
      { q: 'Which keyword fixes the 3,3,3 setTimeout loop with a one-word change?', options: ['const', 'let', 'static', 'this'], answer: 1, why: '`let` creates a new binding for each loop iteration (const would throw when i++ runs).' },
    ],
  },

  /* =============================================================== 5 */
  {
    id: 'functions', cat: 'foundations', icon: 'ƒ', title: 'Functions',
    tagline: 'Declarations, expressions, arrows, parameters and the many ways to call them.',
    problem: 'Functions are the main building block of JavaScript: they are values you can store, pass around and return. Knowing the forms and their differences stops a whole class of bugs.',
    demos: [],
    tryIt: [],
    body: [
      {
        h: 'Four ways to write a function',
        code: [{ t: 'Same job, different forms', src: `// 1. Declaration: hoisted, has a name\nfunction add(a, b) { return a + b; }\n\n// 2. Expression: a value stored in a variable (not hoisted as a function)\nconst add2 = function (a, b) { return a + b; };\n\n// 3. Arrow function: short, no own this / arguments / new\nconst add3 = (a, b) => a + b;\nconst square = (x) => x * x;          // one param: parentheses optional\nconst makeUser = (name) => ({ name });// returning an object literal needs ( )\n\n// 4. Method shorthand inside objects/classes\nconst calc = { add(a, b) { return a + b; } };` }],
        p: ['**Functions are first-class citizens**: they are ordinary values. You can assign them to variables, put them in arrays/objects, pass them as arguments (callbacks) and return them from other functions (higher-order functions). The next lessons build on exactly that.'],
      },
      {
        h: 'Arrow functions vs regular functions',
        list: ['Arrows have **no own `this`**: they use the `this` of the surrounding code (lexical `this`). Perfect for callbacks inside methods.', 'No `arguments` object (use rest parameters), and they **cannot be used with `new`**.', 'Implicit return: `x => x * 2` returns the expression. With braces you need `return`.', 'Don\'t use arrows as object methods or prototype methods when you need `this` to be the object.'],
        code: [{ t: 'Where arrows shine and where they fail', src: `const timer = {\n  seconds: 0,\n  start() {\n    setInterval(() => { this.seconds++; }, 1000); // ✅ arrow: this === timer\n  },\n  bad: () => this.seconds,   // ❌ arrow as method: this is NOT timer\n};\n\nfunction Old() {\n  this.n = 0;\n  setInterval(function () { this.n++; }, 1000); // ❌ this is wrong in here\n}` }],
      },
      {
        h: 'Parameters: defaults, rest and spread',
        code: [{ t: 'Modern parameters', src: `function greet(name = 'friend', punctuation = '!') {\n  return \`Hello \${name}\${punctuation}\`;\n}\ngreet();            // "Hello friend!"\ngreet('Asha', '?'); // "Hello Asha?"\ngreet(undefined, '.'); // defaults only trigger on undefined\n\n// Rest: collect the remaining arguments into a real array\nfunction sum(...nums) { return nums.reduce((a, b) => a + b, 0); }\nsum(1, 2, 3, 4);    // 10\n\n// Spread: expand an array into arguments\nMath.max(...[3, 9, 4]); // 9\n\n// "Named arguments" with destructuring\nfunction draw({ x = 0, y = 0, color = 'black' } = {}) { /* … */ }\ndraw({ color: 'red' });` }],
        trap: 'Primitives are passed **by value**, but objects are passed by *reference-value*: the function can mutate the caller\'s object. Reassigning the parameter does not affect the caller.',
      },
      {
        h: 'Immediately-invoked, recursive, pure',
        code: [{ t: 'Patterns you will meet', src: `// IIFE: runs once, creates a private scope\n(() => {\n  const secret = 42;\n  console.log('runs immediately');\n})();\n\n// Recursion: a function that calls itself (needs a base case!)\nconst factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));\nfactorial(5); // 120\n\n// Pure function: same input → same output, no side effects\nconst addTax = (price, rate) => price * (1 + rate);   // ✅ pure\nlet total = 0;\nconst addToTotal = (n) => (total += n);               // ❌ impure (changes outside state)` }],
      },
      {
        h: 'Closures, currying and composition',
        p: ['Because functions are values and closures remember scope, you can build functions that build functions.'],
        code: [{ t: 'Currying & compose', src: `// Currying: turn f(a, b) into f(a)(b)\nconst add = (a) => (b) => a + b;\nconst add10 = add(10);\nadd10(5); // 15\n\n// Composition: chain small functions\nconst compose = (...fns) => (x) => fns.reduceRight((v, f) => f(v), x);\nconst trim = (s) => s.trim();\nconst shout = (s) => s.toUpperCase() + '!';\nconst clean = compose(shout, trim);\nclean('  hello '); // "HELLO!"` }],
      },
    ],
    terms: [{ t: 'First-class', d: 'Functions are values: store, pass, return them.' }, { t: 'Arrow function', d: '`(x) => x * 2`: concise, lexical `this`, no `new`.' }, { t: 'Rest parameter', d: '`...args` collects extra arguments into an array.' }, { t: 'Pure function', d: 'No side effects; same inputs always give the same output.' }, { t: 'Currying', d: 'Transforming f(a, b) into f(a)(b).' }],
    use: ['Arrow functions for short callbacks.', 'Declarations for top-level named helpers.', 'Destructured option objects for functions with many parameters.'],
    watch: ['Arrow functions as methods that need `this`.', 'Forgetting parentheses when an arrow returns an object literal.', 'Mutating object arguments by accident.'],
    interview: [{ q: 'Difference between function declaration and expression?', a: 'A declaration is fully hoisted (callable before its line); an expression is a value assigned to a variable and follows that variable\'s hoisting (undefined for var, TDZ for let/const).' }, { q: 'Why can\'t you use an arrow function as a constructor?', a: 'Arrows have no [[Construct]] behaviour and no `prototype`, so `new` throws a TypeError.' }],
    quiz: [
      { q: 'What does this return?\n\nconst f = (x) => { x * 2 };\nf(4);', options: ['8', 'undefined', '4', 'NaN'], answer: 1, why: 'With curly braces an arrow needs an explicit `return`. Without it the function returns undefined.' },
      { q: 'Which is TRUE about arrow functions?', options: ['They have their own `this`', 'They can be used with `new`', 'They use the `this` from the surrounding scope', 'They are hoisted like declarations'], answer: 2, why: 'Arrow functions capture `this` lexically from where they are defined.' },
    ],
  },

  /* =============================================================== 6 */
  {
    id: 'this', cat: 'foundations', icon: '👉', title: '`this`, call, apply & bind',
    tagline: '`this` is decided by how a function is called.',
    problem: 'You pass `obj.method` as a callback and suddenly `this.name` is undefined. Understanding the four binding rules (plus arrows) makes `this` completely predictable.',
    demos: ['this'],
    tryIt: ['Step through: `user.hi()` works, but the *same function* called as `f()` crashes.', 'Watch what `this` is in each call.', 'Then see `.call()` put it right.'],
    body: [
      {
        h: 'The rules, in priority order',
        p: ['To know what `this` is, find the **call site** (where the function is invoked, not where it is defined) and check these rules from top to bottom:'],
        list: ['**1. `new` binding**: `new Foo()` → `this` is the brand-new object.', '**2. Explicit binding**: `fn.call(obj)`, `fn.apply(obj)`, `fn.bind(obj)` → `this` is `obj`.', '**3. Implicit binding**: `obj.fn()` → `this` is `obj` (the thing left of the dot).', '**4. Default binding**: plain `fn()` → `undefined` in strict mode / modules / classes (global object in sloppy scripts).', '**Arrow functions** ignore all of this and use the `this` of the code around them.'],
        code: [{ t: 'All four at once', src: `function show() { return this?.name; }\n\nconst a = { name: 'A', show };\nconst b = { name: 'B' };\n\na.show();           // "A"       implicit: left of the dot\nshow();             // undefined default (strict)\nshow.call(b);       // "B"       explicit\nconst bound = show.bind(b);\nbound();            // "B"       permanently bound\nbound.call(a);      // "B"       bind wins over call\nnew show();         // a new {} — "new" wins over everything` }],
      },
      {
        h: 'call, apply, bind',
        list: ['`fn.call(thisArg, a, b)`: invoke now, arguments listed.', '`fn.apply(thisArg, [a, b])`: invoke now, arguments in an array.', '`fn.bind(thisArg, a)`: **returns a new function** with `this` (and optionally some arguments) fixed for later.'],
        code: [{ t: 'Borrowing and partial application', src: `const nums = [5, 1, 9];\nMath.max.apply(null, nums);      // 9   (today: Math.max(...nums))\n\nfunction multiply(a, b) { return a * b; }\nconst double = multiply.bind(null, 2);   // partial application\ndouble(21);  // 42\n\n// Borrow an array method for array-likes\nArray.prototype.map.call('abc', (c) => c.toUpperCase()); // ['A','B','C']` }],
      },
      {
        h: 'Losing `this`: the classic bug and its three fixes',
        code: [{ t: 'Passing a method as a callback', src: `class Counter {\n  count = 0;\n  inc() { this.count++; }\n}\nconst c = new Counter();\nsetTimeout(c.inc, 0);              // ❌ this is undefined: count never changes\n\nsetTimeout(c.inc.bind(c), 0);      // ✅ fix 1: bind\nsetTimeout(() => c.inc(), 0);      // ✅ fix 2: wrap in an arrow\n\nclass Counter2 {\n  count = 0;\n  inc = () => { this.count++; };   // ✅ fix 3: arrow class field (one copy per instance)\n}` }],
        tip: 'Rule of thumb: "what is to the left of the dot at the moment of the call?" If there is nothing, `this` is not what you hoped.',
      },
      {
        h: '`this` in different places',
        list: ['**Event handlers (`addEventListener`)** with a normal function: `this` is the element. Arrow: lexical.', '**Class methods**: `this` is the instance when called as `instance.method()`.', '**Top level of an ES module**: `undefined`. In a Node CommonJS file: `module.exports`. In a browser classic script: `window`.', '**`globalThis`** is the universal name for the global object (window / self / global).'],
      },
    ],
    terms: [{ t: 'Call site', d: 'The place where a function is invoked. `this` depends on it.' }, { t: 'Implicit binding', d: '`obj.method()` sets this to obj.' }, { t: 'Explicit binding', d: 'call / apply / bind choose this manually.' }, { t: 'Lexical this', d: 'Arrow functions take this from the enclosing scope.' }],
    use: ['`bind` for callbacks that need a fixed `this`.', 'Arrow functions inside methods to keep the outer `this`.'],
    watch: ['Extracting a method (`const {inc} = counter`) and calling it alone.', 'Arrow functions as object methods.', '`bind` returns a new function: you cannot rebind it.'],
    interview: [{ q: 'How do you determine `this`?', a: 'Look at the call site: new → explicit (call/apply/bind) → implicit (obj.fn()) → default (undefined in strict/global in sloppy). Arrow functions use the enclosing scope\'s this and cannot be rebound.' }, { q: 'call vs apply vs bind?', a: 'call and apply invoke immediately (arguments listed vs in an array). bind returns a new function with this (and optional leading args) pre-set.' }],
    quiz: [
      { q: 'const obj = { n: 1, get() { return this.n; } };\nconst g = obj.get;\nWhat does g() do in strict mode?', options: ['Returns 1', 'Returns undefined', 'Throws a TypeError', 'Returns null'], answer: 2, why: 'With no object on the left of the call, this is undefined, and `undefined.n` throws a TypeError.' },
      { q: 'Which one returns a NEW function instead of calling immediately?', options: ['call', 'apply', 'bind', 'all of them'], answer: 2, why: 'bind returns a bound function; call and apply invoke at once.' },
    ],
  },
];
