/*
 * ES topics. Extra fields vs core topics:
 *   year: 2015, edition: 'ES6 / ES2015', features: [{ n, d, old?, now }]
 */

export const ES1 = [
  /* ---------------------------------------------------------------- overview */
  {
    id: 'es-overview', cat: 'es', year: 0, icon: '🗺️', title: 'ES versions: the map',
    tagline: 'What ES6, ES2015 … ES2026 mean, and how a feature becomes JavaScript.',
    problem: 'People say "ES6", "ES2015", "ESNext" and "modern JS" interchangeably. Here is the vocabulary, the yearly timeline and the process that decides what lands in the language.',
    demos: ['timeline'],
    tryIt: ['Click a year on the timeline to see its headline features.', 'Notice how big **ES2015** is compared with every later year.', 'Use the topic list on the left to dive into each edition.'],
    body: [
      {
        h: 'JavaScript vs ECMAScript',
        p: ['**ECMAScript (ES)** is the *specification* (the standard, ECMA-262). **JavaScript** is the most popular *implementation* of it (V8, SpiderMonkey, JavaScriptCore). Browsers and Node.js add their own APIs on top (DOM, `fetch`, `fs`), which are **not** part of ECMAScript.', 'The standard is written by **TC39**, a committee of browser vendors, companies and community members. Since 2015 a new edition is published **every June** and named by year: ES2015, ES2016… (so "ES6" = "ES2015", the 6th edition).'],
      },
      {
        h: 'How a feature gets in: the TC39 stages',
        list: ['**Stage 0 – Strawperson**: an idea.', '**Stage 1 – Proposal**: a champion, a problem statement, rough solution.', '**Stage 2 – Draft**: precise spec text. Syntax is expected to be stable.', '**Stage 3 – Candidate**: spec complete; implementers (browsers) build it and give feedback.', '**Stage 4 – Finished**: two shipping implementations + tests. It is included in the **next June edition**.'],
        tip: 'You can use Stage 3–4 features once your target browsers/Node support them (check MDN or caniuse). Bundlers/transpilers (Babel, esbuild, TypeScript) can compile newer syntax down for older targets.',
      },
      {
        h: 'ESNext and polyfills',
        p: ['**ESNext** is a moving label for "whatever is coming after the latest edition". Language **syntax** (like `?.` or `class` fields) needs transpiling to work in old engines; new **library** features (like `Array.prototype.at` or `Object.groupBy`) can be added with a **polyfill** (e.g. `core-js`) that defines them if missing.'],
        code: [{ t: 'Feature detection', src: `if (typeof Object.groupBy === 'function') {\n  // use native\n} else {\n  // fall back or polyfill\n}\n\n// In Node: node --version, and check node.green for per-feature support\n// In package.json: "engines": { "node": ">=20" }` }],
      },
      {
        h: 'The cheat sheet: one headline per year',
        list: ['**ES2015 (ES6)**: let/const, arrows, classes, modules, promises, destructuring, template literals, generators, Map/Set, Proxy. *The giant leap.*', '**ES2016**: `Array.includes`, `**`.', '**ES2017**: `async/await`, `Object.entries/values`, string padding.', '**ES2018**: object spread/rest, async iteration, `Promise.finally`, regex upgrades.', '**ES2019**: `flat/flatMap`, `Object.fromEntries`, optional catch binding.', '**ES2020**: `?.`, `??`, `BigInt`, `Promise.allSettled`, dynamic `import()`, `globalThis`.', '**ES2021**: `replaceAll`, `Promise.any`, logical assignment `??= ||= &&=`, numeric separators.', '**ES2022**: class fields + `#private`, top-level `await`, `.at()`, `Object.hasOwn`, `Error.cause`.', '**ES2023**: `findLast`, non-mutating `toSorted/toReversed/with`.', '**ES2024**: `Object.groupBy`, `Promise.withResolvers`, resizable ArrayBuffers, `v` regex flag.', '**ES2025**: Iterator helpers, Set methods, `Promise.try`, JSON modules, `RegExp.escape`.', '**ES2026**: `Error.isError`, `Array.fromAsync`, `Math.sumPrecise`, Uint8Array base64/hex, `JSON.parse` source access, Iterator sequencing.'],
      },
    ],
    terms: [{ t: 'ECMAScript', d: 'The standard (ECMA-262) that JavaScript implements.' }, { t: 'TC39', d: 'The committee that evolves the language.' }, { t: 'Stage 4', d: 'A finished proposal, shipping in the next yearly edition.' }, { t: 'Polyfill', d: 'Code that adds a missing library feature.' }, { t: 'Transpiler', d: 'Compiles new syntax to older syntax (Babel, TypeScript).' }],
    use: ['Deciding what you can safely use for your browser/Node targets.'],
    watch: ['Syntax cannot be polyfilled, only transpiled.', 'Edition membership and browser support are different things: always check support tables.'],
    interview: [{ q: 'What is the difference between ES6 and ES2015?', a: 'None: they are the same edition. After ES6, editions are named by publication year (ES2016, ES2017…).' }],
    quiz: [{ q: 'A proposal reaches Stage 4. What does that mean?', options: ['It is just an idea', 'It is finished and will be in the next yearly ECMAScript edition', 'Browsers must ship it within a week', 'It was rejected'], answer: 1, why: 'Stage 4 means two shipping implementations and tests: it is added to the next edition.' }],
  },

  /* ---------------------------------------------------------------- ES2015 a */
  {
    id: 'es2015a', cat: 'es', year: 2015, icon: '🧱', title: 'ES2015 · Everyday syntax',
    edition: 'ES6 / ES2015 (part 1)',
    tagline: 'let/const, arrows, template literals, destructuring, spread/rest, defaults and shorthand.',
    problem: 'ES2015 is the biggest upgrade JavaScript has had: it changed how all modern code is written. Part 1 covers the syntax you type every day.',
    demos: ['destructure', 'looplab'],
    tryIt: ['Cycle through the destructuring presets.', 'Compare `var` and `let` in the loop lab.'],
    features: [
      { n: 'let & const', d: 'Block scope and the Temporal Dead Zone replace `var`.', old: `var x = 1;\nif (true) { var x = 2; }\nconsole.log(x); // 2 (leaked!)`, now: `let x = 1;\nif (true) { let x = 2; }\nconsole.log(x); // 1` },
      { n: 'Arrow functions', d: 'Short syntax, lexical `this`.', old: `var self = this;\nbtn.onclick = function () { self.count++; };\n[1, 2].map(function (n) { return n * 2; });`, now: `btn.onclick = () => this.count++;\n[1, 2].map((n) => n * 2);` },
      { n: 'Template literals', d: 'Backticks: interpolation, multi-line and tagged templates.', old: `var s = 'Hi ' + name + ',\\n' +\n        'you are ' + age;`, now: `const s = \`Hi \${name},\nyou are \${age}\`;` },
      { n: 'Destructuring', d: 'Unpack arrays and objects into variables.', old: `var name = user.name;\nvar age = user.age;\nvar tmp = a; a = b; b = tmp;`, now: `const { name, age } = user;\n[a, b] = [b, a];` },
      { n: 'Default parameters', d: 'Defaults apply when an argument is `undefined`.', old: `function f(x) {\n  x = x === undefined ? 10 : x;\n}`, now: `function f(x = 10) { /* … */ }` },
      { n: 'Rest & spread', d: '`...` collects (rest) or expands (spread).', old: `Math.max.apply(null, nums);\nvar copy = arr.slice();\nvar args = Array.prototype.slice.call(arguments);`, now: `Math.max(...nums);\nconst copy = [...arr];\nfunction f(...args) {}` },
      { n: 'Enhanced object literals', d: 'Shorthand properties and methods, computed keys.', old: `var o = { name: name, greet: function () {} };\no[prefix + 'Id'] = 1;`, now: `const o = { name, greet() {}, [prefix + 'Id']: 1 };` },
      { n: 'for…of', d: 'Loop over values of any iterable (arrays, strings, Maps, Sets, generators).', old: `for (var i = 0; i < arr.length; i++) { var v = arr[i]; }`, now: `for (const v of arr) { /* break/continue/await OK */ }` },
      { n: 'New built-in helpers', d: 'Small but constantly used.', old: `str.indexOf('a') !== -1;\nstr.indexOf('x') === 0;\narr.filter(f)[0];\nObject.keys(o).forEach(k => t[k] = o[k]);`, now: `str.includes('a');\nstr.startsWith('x');\narr.find(f);\nObject.assign(t, o);\n'ab'.repeat(2); Number.isInteger(5); Math.trunc(-1.7);` },
    ],
    body: [
      { h: 'Why these matter together', p: ['Individually each feature is small; together they make code shorter, clearer and less bug-prone. A typical modern line such as `const { data = [], ...meta } = await fetchPage(opts);` uses destructuring, defaults, rest and `await` in a single expression.'], code: [{ t: 'Modern style in one function', src: `const summarize = ({ items = [], tax = 0.2 } = {}) => {\n  const total = items.reduce((s, { price, qty = 1 }) => s + price * qty, 0);\n  return { total, withTax: +(total * (1 + tax)).toFixed(2), count: items.length };\n};\nsummarize({ items: [{ price: 10, qty: 2 }, { price: 5 }] });\n// { total: 25, withTax: 30, count: 2 }` }] },
    ],
    terms: [{ t: 'Block scope', d: 'let/const live only inside their { } block.' }, { t: 'Lexical this', d: 'Arrows use the surrounding this.' }, { t: 'Spread / rest', d: 'Same `...`: expand when used in a call/literal, collect when used in parameters or patterns.' }],
    use: ['All new code: this is simply "how JavaScript is written now".'],
    watch: ['Arrows can\'t be constructors or object methods that need `this`.', 'Spread copies are shallow.'],
    quiz: [{ q: 'const [a, , b = 5] = [1, 2]; What are a and b?', options: ['a=1, b=2', 'a=1, b=5', 'a=2, b=5', 'a=1, b=undefined'], answer: 1, why: 'The empty slot skips 2; the third item is missing (undefined) so the default 5 applies.' }],
  },

  /* ---------------------------------------------------------------- ES2015 b */
  {
    id: 'es2015b', cat: 'es', year: 2015, icon: '📚', title: 'ES2015 · Modules, classes & promises',
    edition: 'ES6 / ES2015 (part 2)',
    tagline: 'import/export, class, Promise: the structural upgrades.',
    problem: 'Before ES2015 there were no modules, no classes and no standard promises. Everyone invented their own (script tags, IIFE patterns, CommonJS/AMD, prototype libraries, Q/Bluebird).',
    demos: [],
    tryIt: [],
    features: [
      { n: 'ES Modules (import / export)', d: 'File-level scope, static imports, tree-shaking. `<script type="module">` and Node `.mjs` / `"type": "module"`.', old: `// CommonJS\nconst fs = require('fs');\nmodule.exports = { add };`, now: `// math.js\nexport const add = (a, b) => a + b;\nexport default function main() {}\n// app.js\nimport main, { add } from './math.js';\nimport * as math from './math.js';` },
      { n: 'class', d: 'Syntax over prototypes: constructor, methods, extends, super, static.', old: `function Dog(n) { this.n = n; }\nDog.prototype.bark = function () {};`, now: `class Dog {\n  constructor(n) { this.n = n; }\n  bark() {}\n}` },
      { n: 'Promise', d: 'A standard object for async results (see the Promises lesson).', old: `getUser(1, function (e, u) {\n  getOrders(u.id, function (e, o) { /* … */ });\n});`, now: `getUser(1)\n  .then((u) => getOrders(u.id))\n  .then((o) => { /* … */ });` },
    ],
    body: [
      {
        h: 'How modules work',
        list: ['Each module has its **own scope**: top-level variables are not global.', '`export` (named, many per file) and `export default` (one per file).', '`import` is **static and hoisted**: imports are resolved before the module runs, which enables tree-shaking (dropping unused exports).', 'Imports are **live read-only bindings**, not copies.', 'Modules run **once** and are cached; they are always in **strict mode**.'],
        code: [{ t: 'Patterns', src: `// utils.js\nexport function slug(s) { return s.toLowerCase().replace(/\\W+/g, '-'); }\nexport const VERSION = '1.0';\nexport { slug as toSlug };           // re-export under another name\nexport * from './dates.js';          // re-export everything\nexport { default as Button } from './Button.js';\n\n// app.js\nimport { slug, VERSION as v } from './utils.js';\nconst { heavy } = await import('./heavy.js');    // dynamic import (ES2020): lazy-load\n\n// index.html\n// <script type="module" src="app.js"></script>   ← deferred by default` }],
      },
      {
        h: 'CommonJS vs ES modules in Node',
        code: [{ t: 'Differences you will hit', src: `// CommonJS: synchronous, dynamic, exports are a copy\nconst x = require('./x');\nif (cond) require('./y');\n__dirname, __filename;\n\n// ESM: static, async-loaded, live bindings\nimport x from './x.js';              // file extension is REQUIRED in Node ESM\nimport.meta.url;                     // replaces __filename\nimport { createRequire } from 'node:module';\n\n// package.json: { "type": "module" }  → .js files are ESM` }],
        trap: 'Circular imports work but can give you `undefined`/TDZ errors if a module uses an import before the other module has finished evaluating.',
      },
    ],
    terms: [{ t: 'Named / default export', d: 'Many per module vs one main export.' }, { t: 'Live binding', d: 'Imports reflect later changes to the exported variable.' }, { t: 'Tree-shaking', d: 'Bundlers remove exports nobody imports.' }],
    use: ['Every modern codebase: split code into modules.'],
    watch: ['Mixing CJS and ESM without care.', 'Forgetting `.js` extensions in Node ESM.', 'Circular dependencies.'],
    quiz: [{ q: 'ES module imports are:', options: ['Copies of the exported value', 'Live read-only bindings', 'Always dynamic', 'Global variables'], answer: 1, why: 'If the exporting module changes its variable, importers see the new value. They cannot assign to the import.' }],
  },

  /* ---------------------------------------------------------------- ES2015 c */
  {
    id: 'es2015c', cat: 'es', year: 2015, icon: '🔁', title: 'ES2015 · Iterators, generators & symbols',
    edition: 'ES6 / ES2015 (part 3)',
    tagline: 'The protocol behind for…of, spread and async iteration, plus pausable functions.',
    problem: 'How does `for (const x of something)` know how to walk `something`? Through the **iterator protocol**, and generators are the easiest way to write one.',
    demos: ['generator'],
    tryIt: ['Step through: the generator **pauses** at each `yield` and resumes on the next `next()` call.', 'Watch the value sent *into* the generator (`next("hi")`).', 'Look at the state table: `running` vs `suspended` vs `done`.'],
    features: [
      { n: 'Symbols', d: 'Unique, non-colliding keys. Well-known symbols (`Symbol.iterator`, `Symbol.toPrimitive`, `Symbol.asyncIterator`) customise language behaviour.', old: `obj._internalId = 1;  // collisions possible`, now: `const id = Symbol('id');\nconst o = { [id]: 1 };\nSymbol('a') === Symbol('a'); // false` },
      { n: 'Iterators', d: 'An object with `next()` returning `{ value, done }`. An *iterable* has `[Symbol.iterator]()`.', old: `// only arrays & array-likes were loopable`, now: `const it = [1, 2][Symbol.iterator]();\nit.next(); // { value: 1, done: false }\nit.next(); // { value: 2, done: false }\nit.next(); // { value: undefined, done: true }` },
      { n: 'Generators function*', d: 'Functions that can pause with `yield` and resume. Lazy, infinite sequences become easy.', old: `// hand-written state machines`, now: `function* ids() { let i = 0; while (true) yield ++i; }\nconst g = ids(); g.next().value; // 1` },
    ],
    body: [
      {
        h: 'Who uses the iterator protocol?',
        p: ['`for…of`, spread (`[...x]`), array destructuring, `Array.from`, `new Map(iterable)`, `new Set(iterable)`, `Promise.all(iterable)`, `yield*` and `Object.fromEntries` all consume iterables. Arrays, strings, Maps, Sets, `arguments`, NodeLists and generator objects are iterable. Plain objects are **not**.'],
        code: [{ t: 'Make your own class iterable', src: `class Playlist {\n  constructor(...songs) { this.songs = songs; }\n  *[Symbol.iterator]() { yield* this.songs; }       // generator as iterator\n}\nconst pl = new Playlist('A', 'B', 'C');\n[...pl];                       // ['A','B','C']\nfor (const s of pl) console.log(s);\nconst [first] = pl;            // 'A'` }],
      },
      {
        h: 'Generators in practice',
        code: [{ t: 'Lazy sequences and two-way talk', src: `function* take(n, iter) {\n  let i = 0;\n  for (const x of iter) { if (i++ >= n) return; yield x; }\n}\nfunction* naturals() { let n = 1; while (true) yield n++; }\nfunction* map(fn, iter) { for (const x of iter) yield fn(x); }\n\n[...take(5, map((x) => x * x, naturals()))];  // [1, 4, 9, 16, 25]\n// Only 5 values were ever computed: it is lazy.\n\nfunction* chat() {\n  const name = yield 'What is your name?';   // pause; value comes from next(arg)\n  yield \`Hello \${name}\`;\n}\nconst c = chat(); c.next(); c.next('Asha'); // { value: 'Hello Asha', done: false }` }],
        tip: 'Generators are also the idea behind `async/await`: before ES2017, libraries like `co` ran generators that yielded promises. Redux-Saga still does.',
      },
    ],
    terms: [{ t: 'Iterable', d: 'Has [Symbol.iterator]() returning an iterator.' }, { t: 'Iterator', d: 'Has next() → { value, done }.' }, { t: 'Generator', d: 'function* that can pause at yield.' }, { t: 'Symbol', d: 'Unique primitive used as a property key.' }],
    use: ['Custom collections, lazy pipelines, pagination, state machines.'],
    watch: ['Plain objects are not iterable: use `Object.entries(obj)`.', 'Generators are single-use: once done they stay done.', 'Infinite generators + spread = infinite loop.'],
    quiz: [{ q: 'Which of these is NOT iterable by default?', options: ['A string', 'A Set', 'A plain object {a: 1}', 'An array'], answer: 2, why: 'Plain objects have no Symbol.iterator. Use Object.entries/keys/values.' }],
  },

  /* ---------------------------------------------------------------- ES2015 d */
  {
    id: 'es2015d', cat: 'es', year: 2015, icon: '🗃️', title: 'ES2015 · Map, Set, WeakMap, Proxy & Reflect',
    edition: 'ES6 / ES2015 (part 4)',
    tagline: 'Real collections and meta-programming.',
    problem: 'Plain objects make poor dictionaries (string keys only, inherited keys, no size) and arrays are poor for uniqueness. ES2015 added proper collections, and Proxy lets you intercept object operations.',
    demos: [],
    tryIt: [],
    features: [
      { n: 'Map', d: 'Key-value pairs with ANY key type, insertion order and `.size`.', old: `var counts = {};\nwords.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });`, now: `const counts = new Map();\nfor (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);\ncounts.size; [...counts]; // entries` },
      { n: 'Set', d: 'A collection of unique values with O(1) `has`.', old: `var uniq = arr.filter(function (x, i) { return arr.indexOf(x) === i; });`, now: `const uniq = [...new Set(arr)];\nconst s = new Set([1, 2]); s.add(3); s.has(2); s.delete(1);` },
      { n: 'WeakMap / WeakSet', d: 'Keys are held *weakly*: when nothing else references the key object it can be garbage-collected. Not iterable. Ideal for private data and caches keyed by objects.', now: `const meta = new WeakMap();\nfunction track(el) { meta.set(el, { clicks: 0 }); }\n// when el is removed from the DOM and unreferenced,\n// its entry vanishes automatically: no leak` },
      { n: 'Proxy', d: 'Wrap an object and intercept get/set/has/delete/call…: validation, logging, reactivity (Vue 3 is built on it).', now: `const guarded = new Proxy({}, {\n  set(t, k, v) {\n    if (k === 'age' && typeof v !== 'number') throw new TypeError('age must be a number');\n    return Reflect.set(t, k, v);\n  },\n  get: (t, k) => (k in t ? t[k] : \`no \${String(k)}\`),\n});\nguarded.age = 30;\nguarded.nope; // "no nope"` },
      { n: 'Reflect', d: 'Functional versions of object operations; the natural partner of Proxy traps.', now: `Reflect.has({ a: 1 }, 'a');        // true\nReflect.ownKeys({ a: 1, [Symbol('s')]: 2 });\nReflect.getPrototypeOf([]) === Array.prototype;` },
    ],
    body: [
      {
        h: 'Map vs object, Set vs array',
        list: ['**Map**: any key type, ordered, `.size`, fast add/delete, directly iterable. **Object**: fixed shape records, JSON-friendly.', '**Set**: dedupe and membership. `new Set(arr).size` is the number of unique items.', 'Both keep **insertion order** and use **SameValueZero** (so `NaN` equals `NaN`).'],
        code: [{ t: 'Everyday Map and Set', src: `const m = new Map([['a', 1]]);\nm.set({ id: 1 }, 'object as a key').set(NaN, 'nan works');\nm.get('a'); m.has('a'); m.delete('a');\nfor (const [k, v] of m) console.log(k, v);\nnew Map(Object.entries({ x: 1 }));        // object → Map\nObject.fromEntries(new Map([['x', 1]]));  // Map → object\n\nconst a = new Set([1, 2, 3]), b = new Set([2, 3, 4]);\nconst inter = new Set([...a].filter((x) => b.has(x))); // {2,3}  (ES2025 has a.intersection(b))` }],
      },
    ],
    terms: [{ t: 'Map / Set', d: 'Keyed and unique collections.' }, { t: 'Weak reference', d: 'Does not stop garbage collection.' }, { t: 'Proxy trap', d: 'A handler that intercepts an operation.' }],
    use: ['Map for caches and counters, Set for dedupe, Proxy for reactivity/validation.'],
    watch: ['`JSON.stringify(map)` gives `{}`: convert first.', 'Proxies add overhead and surprise: use sparingly.', 'WeakMap keys must be objects (or non-registered symbols).'],
    quiz: [{ q: 'You need to count word frequencies and keep insertion order with `.size`. Best choice?', options: ['Array', 'Map', 'WeakMap', 'String'], answer: 1, why: 'Map has set/get/size, any key type and keeps order.' }],
  },

  /* ---------------------------------------------------------------- 2016-2017 */
  {
    id: 'es2016', cat: 'es', year: 2016, icon: '🧪', title: 'ES2016 & ES2017',
    edition: 'ES2016 + ES2017',
    tagline: 'A small 2016, then async/await changes everything in 2017.',
    problem: 'ES2016 was deliberately tiny (the committee moved to yearly releases). ES2017 brought the feature that changed async JavaScript forever.',
    demos: ['async'],
    tryIt: ['Replay the async/await trace and watch how it maps onto promises.'],
    features: [
      { n: '[ES2016] Array.prototype.includes', d: 'Membership test that also finds `NaN`.', old: `arr.indexOf(x) !== -1;\n[NaN].indexOf(NaN); // -1`, now: `arr.includes(x);\n[NaN].includes(NaN); // true` },
      { n: '[ES2016] Exponent operator **', d: 'Right-associative power operator.', old: `Math.pow(2, 10);`, now: `2 ** 10;       // 1024\nlet x = 3; x **= 2; // 9` },
      { n: '[ES2017] async / await', d: 'Promises that read like synchronous code.', old: `getUser().then(function (u) {\n  return getPosts(u.id);\n}).then(render).catch(handle);`, now: `try {\n  const u = await getUser();\n  render(await getPosts(u.id));\n} catch (e) { handle(e); }` },
      { n: '[ES2017] Object.values / entries', d: 'Companions to Object.keys.', old: `Object.keys(o).map(function (k) { return o[k]; });`, now: `Object.values(o);\nObject.entries(o); // [[k, v], …]` },
      { n: '[ES2017] padStart / padEnd', d: 'Pad strings to a length.', old: `('000' + n).slice(-3);`, now: `String(n).padStart(3, '0');` },
      { n: '[ES2017] Trailing commas in parameters', d: 'Cleaner diffs when adding parameters or arguments.', now: `function f(\n  a,\n  b,\n) {}\nf(1, 2,);` },
      { n: '[ES2017] Object.getOwnPropertyDescriptors', d: 'Copy objects including getters/setters properly.', now: `const clone = Object.create(\n  Object.getPrototypeOf(src),\n  Object.getOwnPropertyDescriptors(src)\n);` },
      { n: '[ES2017] SharedArrayBuffer & Atomics', d: 'Shared memory between Web Workers with safe atomic operations (needs cross-origin isolation in browsers).', now: `const sab = new SharedArrayBuffer(8);\nconst view = new Int32Array(sab);\nAtomics.add(view, 0, 1);` },
    ],
    body: [],
    terms: [{ t: 'async function', d: 'Always returns a promise.' }, { t: 'Atomics', d: 'Race-free operations on shared memory.' }],
    use: ['`includes`, `entries`, `padStart`, `async/await` daily.'],
    watch: ['`await` outside async functions/modules is a SyntaxError (before top-level await in ES2022).'],
    quiz: [{ q: 'Which ES2017 feature made promise code look synchronous?', options: ['Generators', 'async/await', 'Proxy', 'WeakMap'], answer: 1, why: 'async/await arrived in ES2017.' }],
  },

  /* ---------------------------------------------------------------- 2018-2019 */
  {
    id: 'es2018', cat: 'es', year: 2018, icon: '🌊', title: 'ES2018 & ES2019',
    edition: 'ES2018 + ES2019',
    tagline: 'Object spread, async iteration, regex power-ups, flat/fromEntries.',
    problem: 'Two mid-size releases that filled gaps: spread for objects, streaming async data, nicer regexes and everyday array/object helpers.',
    demos: [],
    tryIt: [],
    features: [
      { n: '[ES2018] Object rest / spread', d: 'Spread and rest for objects, the backbone of immutable updates.', old: `var merged = Object.assign({}, a, b);`, now: `const merged = { ...a, ...b };\nconst { id, ...rest } = user;` },
      { n: '[ES2018] for await…of & async generators', d: 'Consume streams and paginated async data one chunk at a time.', now: `async function* pages(url) {\n  let next = url;\n  while (next) { const r = await (await fetch(next)).json(); yield r.items; next = r.next; }\n}\nfor await (const items of pages('/api')) render(items);` },
      { n: '[ES2018] Promise.prototype.finally', d: 'Run cleanup whether the promise fulfils or rejects.', old: `p.then(function (v) { hide(); return v; }, function (e) { hide(); throw e; });`, now: `p.finally(() => hide());` },
      { n: '[ES2018] Regex: named groups, lookbehind, dotAll, unicode property escapes', d: 'More readable and more powerful patterns.', now: `const { groups: { y, m } } = /(?<y>\\d{4})-(?<m>\\d\\d)/.exec('2026-12');\n/(?<=\\$)\\d+/.exec('cost $42')[0];   // "42"\n/a.b/s.test('a\\nb');                   // true (s = dotAll)\n/\\p{Script=Greek}/u.test('α');        // true` },
      { n: '[ES2019] Array flat() & flatMap()', d: 'Flatten nested arrays; map + flatten in one pass.', old: `[].concat.apply([], nested);`, now: `[[1, [2]], [3]].flat(Infinity); // [1,2,3]\n['a b', 'c'].flatMap((s) => s.split(' '));` },
      { n: '[ES2019] Object.fromEntries', d: 'The inverse of `Object.entries`.', old: `entries.reduce(function (o, kv) { o[kv[0]] = kv[1]; return o; }, {});`, now: `Object.fromEntries([['a', 1], ['b', 2]]);\nObject.fromEntries(new URLSearchParams('x=1&y=2'));` },
      { n: '[ES2019] trimStart / trimEnd', d: 'Trim one side of a string.', now: `'  hi  '.trimStart(); // "hi  "\n'  hi  '.trimEnd();   // "  hi"` },
      { n: '[ES2019] Optional catch binding', d: 'Omit the unused error variable.', old: `try { x(); } catch (e) { /* unused e */ }`, now: `try { x(); } catch { fallback(); }` },
      { n: '[ES2019] Stable Array.prototype.sort', d: 'Equal items keep their original order. Guaranteed by the spec in every engine.', now: `people.sort((a, b) => a.age - b.age);\n// same-age people stay in their previous relative order` },
      { n: '[ES2019] Symbol.description, well-formed JSON.stringify, Function.toString', d: 'Small correctness upgrades.', now: `Symbol('id').description; // "id"` },
    ],
    body: [],
    terms: [{ t: 'Async iterator', d: 'An iterator whose next() returns promises.' }, { t: 'Named group', d: '`(?<name>…)` accessible via match.groups.' }],
    use: ['Object spread for immutable updates; `flat`/`flatMap`; `fromEntries` for object transforms.'],
    watch: ['`finally` receives no argument and its return value is ignored unless it throws.'],
    quiz: [{ q: 'Object.fromEntries([["a", 1], ["b", 2]]) returns:', options: ['[["a",1],["b",2]]', '{ a: 1, b: 2 }', 'Map(2)', 'TypeError'], answer: 1, why: 'fromEntries builds an object from key/value pairs: the reverse of Object.entries.' }],
  },

  /* ---------------------------------------------------------------- 2020 */
  {
    id: 'es2020', cat: 'es', year: 2020, icon: '❓', title: 'ES2020',
    edition: 'ES2020',
    tagline: '?. and ?? finally tame null-checking. Plus BigInt and dynamic import.',
    problem: 'Before ES2020, reaching into possibly-missing data meant long `a && a.b && a.b.c` chains, and `||` defaults broke on `0` and `""`.',
    demos: ['chain'],
    tryIt: ['Set `user` to `null` and compare `user.address.street` with `user?.address?.street`.', 'Set `count` to `0` and compare `||` with `??`.'],
    features: [
      { n: 'Optional chaining ?.', d: 'Short-circuits to `undefined` when the left side is null/undefined. Works for properties, `[]` and calls.', old: `var s = user && user.address && user.address.street;`, now: `const s = user?.address?.street;\nuser?.[key];\nobj.method?.();\narr?.[0]` },
      { n: 'Nullish coalescing ??', d: 'Default only for `null`/`undefined`, not `0`, `""` or `false`.', old: `var n = opts.count || 10; // 0 becomes 10 😱`, now: `const n = opts.count ?? 10; // 0 stays 0` },
      { n: 'BigInt', d: 'Integers of any size, written `123n`. Cannot be mixed with Number in arithmetic.', old: `2 ** 53 + 1 === 2 ** 53; // true: precision lost`, now: `2n ** 64n;               // 18446744073709551616n\nBigInt(Number.MAX_SAFE_INTEGER) + 2n;\ntypeof 1n;               // "bigint"` },
      { n: 'Promise.allSettled', d: 'Wait for all promises and get each outcome.', now: `const r = await Promise.allSettled([a(), b()]);\n// [{status:'fulfilled', value}, {status:'rejected', reason}]` },
      { n: 'Dynamic import()', d: 'Load a module on demand: code-splitting and conditional loading.', old: `// only static imports at the top`, now: `button.onclick = async () => {\n  const { openEditor } = await import('./editor.js');\n  openEditor();\n};` },
      { n: 'globalThis', d: 'One name for the global object in browsers, workers and Node.', old: `typeof window !== 'undefined' ? window : global`, now: `globalThis.setTimeout` },
      { n: 'String.prototype.matchAll', d: 'Iterate every regex match with capture groups.', now: `for (const m of 'a1 b2'.matchAll(/([a-z])(\\d)/g)) console.log(m[1], m[2]);` },
      { n: 'import.meta & export * as ns', d: 'Module metadata and namespace re-exports.', now: `import.meta.url;\nexport * as utils from './utils.js';` },
    ],
    body: [
      { h: 'Rules of thumb for ?. and ??', list: ['`?.` only guards the **immediate** step: `a?.b.c` still throws if `a.b` is undefined.', 'Do not overuse `?.`: it can hide data that *should* exist and silence real bugs.', '`??` cannot be mixed with `||`/`&&` without parentheses.', 'BigInt does not work with `Math.*` or `JSON.stringify` (convert with `toString()`).'] },
    ],
    terms: [{ t: 'Short-circuit', d: 'Stop evaluating as soon as the result is known.' }, { t: 'Nullish', d: 'null or undefined.' }, { t: 'BigInt', d: 'Arbitrary-size integer type.' }],
    use: ['`?.` and `??` everywhere data may be missing; `import()` for lazy loading.'],
    watch: ['`1n + 1` throws a TypeError: convert explicitly.', '`a?.b.c` only protects the first access.'],
    quiz: [{ q: 'const v = 0; v ?? 5 returns:', options: ['5', '0', 'undefined', 'null'], answer: 1, why: '?? only falls back for null/undefined. 0 is kept.' }],
  },

  /* ---------------------------------------------------------------- 2021 */
  {
    id: 'es2021', cat: 'es', year: 2021, icon: '🔧', title: 'ES2021',
    edition: 'ES2021',
    tagline: 'replaceAll, Promise.any, logical assignment, numeric separators.',
    problem: 'A quality-of-life release: the helpers developers kept writing by hand.',
    demos: ['combinators'],
    tryIt: ['Select **any** in the combinator lab and make 2 of 3 tasks fail.'],
    features: [
      { n: 'String.prototype.replaceAll', d: 'Replace every occurrence without a regex.', old: `s.replace(/a/g, 'b');\n// or s.split('a').join('b')`, now: `s.replaceAll('a', 'b');` },
      { n: 'Promise.any', d: 'First fulfilled wins; `AggregateError` if all reject.', now: `const fastest = await Promise.any([mirror1(), mirror2(), mirror3()]);` },
      { n: 'Logical assignment &&=, ||=, ??=', d: 'Assign only when a condition holds, short-circuiting.', old: `if (opts.retries == null) opts.retries = 3;\nobj.count = obj.count || 0;`, now: `opts.retries ??= 3;\nobj.count ||= 0;\nuser.name &&= user.name.trim();` },
      { n: 'Numeric separators', d: 'Underscores make large numbers readable.', old: `var big = 1000000000;`, now: `const big = 1_000_000_000;\nconst mask = 0b1010_0001;` },
      { n: 'WeakRef & FinalizationRegistry', d: 'Hold an object without keeping it alive; get a callback after GC. Advanced: avoid unless building caches.', now: `const ref = new WeakRef(bigObject);\nref.deref()?.doThing();` },
      { n: 'AggregateError', d: 'An error that wraps several errors.', now: `try { await Promise.any([Promise.reject(1), Promise.reject(2)]); }\ncatch (e) { e.errors; /* [1, 2] */ }` },
    ],
    body: [],
    terms: [{ t: 'Logical assignment', d: 'a ??= b means "a = b only if a is nullish".' }],
    use: ['`??=` for defaults on options objects; `replaceAll` for plain text substitution.'],
    watch: ['`replaceAll` with a regex requires the `g` flag.'],
    quiz: [{ q: 'let a = null; a ??= 7; a ??= 9; What is a?', options: ['null', '7', '9', 'undefined'], answer: 1, why: 'The first assignment runs (a was null); the second is skipped (a is now 7).' }],
  },
];
