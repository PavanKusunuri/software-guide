export const CORE3 = [
  /* ============================================================== 13 */
  {
    id: 'arrays', cat: 'data', icon: '🧺', title: 'Arrays & array methods',
    tagline: 'Every method you need, grouped by what it does to your data.',
    problem: 'Arrays have 35+ methods. The trick is not memorising them: it is knowing the *four questions* to ask: does it mutate, what does it return, does it take a callback and which one fits my goal.',
    demos: ['arrays'],
    tryIt: ['Click through **Change it** methods and watch the red "Mutates" banner.', 'Compare `sort()` with `sort(fn)` on `10, 9, 1, 100`.', 'Try `splice`, then `slice`: same look, very different effect.'],
    body: [
      {
        h: 'Arrays are objects with numbered keys',
        p: ['An array is an ordered, zero-indexed, resizable list that can hold anything. Under the hood it is an object whose keys are `"0"`, `"1"`… plus a live `length`. Check for arrays with `Array.isArray(x)`, **not** `typeof`.'],
        code: [{ t: 'Creating arrays', src: `const a = [1, 2, 3];\nconst b = new Array(3);              // [ <3 empty items> ]  (holes, avoid)\nconst c = Array.from({ length: 5 }, (_, i) => i * i);  // [0, 1, 4, 9, 16]\nconst d = Array.of(7);               // [7]\nconst e = [...'abc'];                // ['a','b','c']\nconst f = Array(3).fill(0);          // [0, 0, 0]\n\nconst grid = Array.from({ length: 3 }, () => Array(3).fill(0)); // ✅ independent rows\nconst bad  = Array(3).fill(Array(3).fill(0));                    // ❌ same row ×3\n\na.length = 1;   // truncates!  a → [1]\nArray.isArray(a);  // true` }],
      },
      {
        h: 'Group 1: methods that CHANGE the array (mutate)',
        list: ['`push` / `pop`: add/remove at the **end** (fast).', '`unshift` / `shift`: add/remove at the **start** (slower: everything shifts).', '`splice(start, deleteCount, ...items)`: remove and/or insert anywhere. Returns the removed items.', '`sort`, `reverse`, `fill`, `copyWithin`: rearrange in place.'],
        code: [{ t: 'splice is the Swiss-army knife', src: `const a = ['a', 'b', 'c', 'd', 'e'];\na.splice(1, 2);          // removes 'b','c' → a = ['a','d','e']\na.splice(1, 0, 'X', 'Y');// inserts at 1   → ['a','X','Y','d','e']\na.splice(-1, 1);         // removes last    → ['a','X','Y','d']\n\n// sort: default is alphabetical by string!\n[10, 9, 1, 100].sort();             // [1, 10, 100, 9]  😱\n[10, 9, 1, 100].sort((a, b) => a - b); // [1, 9, 10, 100]\n// compare function: negative → a first, positive → b first, 0 → keep\nusers.sort((a, b) => a.name.localeCompare(b.name));   // text` }],
        trap: 'Mutating methods modify the array that other code may hold. In React state, Redux or any shared data, copy first (`[...arr].sort()`) or use the non-mutating `toSorted/toReversed/toSpliced/with` (ES2023).',
      },
      {
        h: 'Group 2: methods that return a NEW array',
        list: ['`map`, `filter`, `slice(start, end)`, `concat`, spread `[...a, ...b]`', '`flat(depth)`, `flatMap(fn)`', '`toSorted`, `toReversed`, `toSpliced`, `with` (ES2023)'],
        code: [{ t: 'Immutable updates', src: `const todos = [{ id: 1, done: false }, { id: 2, done: false }];\n\nconst added   = [...todos, { id: 3, done: false }];\nconst removed = todos.filter((t) => t.id !== 2);\nconst toggled = todos.map((t) => (t.id === 1 ? { ...t, done: true } : t));\nconst second  = todos.with(1, { id: 2, done: true });   // ES2023\n\n[[1, 2], [3, [4]]].flat();       // [1, 2, 3, [4]]\n[[1, 2], [3, [4]]].flat(Infinity);// [1, 2, 3, 4]\n['a b', 'c'].flatMap((s) => s.split(' ')); // ['a','b','c']` }],
      },
      {
        h: 'Group 3: searching and testing',
        list: ['`indexOf`, `lastIndexOf`, `includes`: look for a **value** (`includes` handles `NaN`).', '`find`, `findIndex`, `findLast`, `findLastIndex`: look for an item by **condition** (callback).', '`some` (any pass?), `every` (all pass?).', '`at(-1)`: element from the end (ES2022).'],
        code: [{ t: 'Pick the right one', src: `const users = [{ id: 1, name: 'Asha', admin: true }, { id: 2, name: 'Ben', admin: false }];\n\nusers.find((u) => u.id === 2);        // { id: 2, name: 'Ben', … }  (or undefined)\nusers.findIndex((u) => u.admin);      // 0 (or -1)\nusers.some((u) => u.admin);           // true\nusers.every((u) => u.name.length > 2);// true\n[NaN].includes(NaN);                  // true\n[NaN].indexOf(NaN);                   // -1  😬\nusers.at(-1).name;                    // "Ben"` }],
      },
      {
        h: 'Group 4: iterating and reducing',
        list: ['`forEach`: do something for each item; **returns undefined**, cannot `break`/`await` properly.', '`for...of`: the best general loop: supports `break`, `continue`, `await`.', '`reduce` / `reduceRight`: fold to a single value.', '`keys()`, `values()`, `entries()`: iterators; `for (const [i, v] of arr.entries())`.', '`join(sep)`: array → string.', 'ES2024: `Object.groupBy(arr, fn)` and `Map.groupBy` replace most hand-written group-by reducers.'],
        code: [{ t: 'Real-world recipes', src: `const nums = [4, 8, 15, 16, 23, 42];\n\nconst max = Math.max(...nums);                       // 42\nconst avg = nums.reduce((s, n) => s + n, 0) / nums.length;\nconst unique = [...new Set([1, 1, 2, 3, 3])];       // [1, 2, 3]\nconst count = ['a','b','a'].reduce((m, x) => ({ ...m, [x]: (m[x] ?? 0) + 1 }), {});\n// { a: 2, b: 1 }\nconst chunks = Array.from({ length: Math.ceil(nums.length / 2) }, (_, i) => nums.slice(i * 2, i * 2 + 2));\n// [[4,8],[15,16],[23,42]]\n\nfor (const [i, n] of nums.entries()) { if (n > 15) { console.log(i, n); break; } }\n\nconst byParity = Object.groupBy(nums, (n) => (n % 2 ? 'odd' : 'even'));\n// { even: [4, 8, 16, 42], odd: [15, 23] }` }],
      },
      {
        h: 'Gotchas worth remembering',
        list: ['`arr.length = 0` empties an array in place; `arr = []` creates a new one (other references keep the old data).', '`map` always returns an array: do not use it just for side effects.', '`Array(3)` creates empty *holes* that `map` skips. Use `Array.from({length: 3})` or `.fill()`.', '`delete arr[1]` leaves a hole: use `splice` instead.', 'Sparse arrays and `forEach` skip holes; `for...of` does not.', 'Copies made with spread/`slice` are **shallow**.'],
      },
    ],
    terms: [{ t: 'Mutating', d: 'Changes the original array: push, pop, shift, unshift, splice, sort, reverse, fill.' }, { t: 'Non-mutating', d: 'Returns a new array: map, filter, slice, concat, flat, toSorted…' }, { t: 'Callback signature', d: '`(item, index, array) => …` for most iteration methods.' }, { t: 'Shallow copy', d: 'Copies the top level only; nested objects stay shared.' }],
    use: ['`map/filter/reduce` pipelines for transforms.', '`find/some/every/includes` for lookups.', '`toSorted/with/toSpliced` (or spread) for immutable updates.'],
    watch: ['Default `sort()` is lexicographic.', '`forEach(async …)` does not wait.', 'Mutating state arrays in React/Redux.', '`indexOf` cannot find NaN.'],
    interview: [{ q: 'splice vs slice?', a: 'splice mutates: removes/inserts and returns the removed items. slice is non-mutating: returns a shallow copy of a range.' }, { q: 'How do you remove duplicates from an array?', a: '`[...new Set(arr)]` for primitives. For objects, filter by a key using a Set/Map of seen keys.' }],
    quiz: [
      { q: 'What is [10, 9, 1].sort() ?', options: ['[1, 9, 10]', '[10, 9, 1]', '[1, 10, 9]', '[9, 10, 1]'], answer: 2, why: 'Without a compare function items are sorted as strings: "1" < "10" < "9".' },
      { q: 'Which method does NOT change the original array?', options: ['splice', 'reverse', 'toSorted', 'sort'], answer: 2, why: 'toSorted (ES2023) returns a sorted copy. The others mutate.' },
    ],
  },

  /* ============================================================== 14 */
  {
    id: 'strings', cat: 'data', icon: '🔤', title: 'Strings & string methods',
    tagline: 'Immutable text, and every method for slicing, searching and reshaping it.',
    problem: 'Strings look simple until you hit emoji, case-insensitive search or a regex. Learn the handful of methods that cover 95% of real text work.',
    demos: ['strings'],
    tryIt: ['Edit the string and watch character indexes (the little numbers).', 'Compare `slice(-5)`, `substring(-5)` and `at(-1)`.', '`replace("o", "0")` vs `replaceAll`.'],
    body: [
      {
        h: 'Strings are immutable',
        p: ['A string is a sequence of UTF-16 code units. You can read `s[0]` but never assign `s[0] = "x"`. Every method returns a **new string** and leaves the original alone. Three quote styles exist: `\'single\'`, `"double"` and `` `template` `` (backticks) for interpolation and multi-line text.'],
        code: [{ t: 'Template literals & tagged templates', src: `const user = 'Asha', n = 3;\nconst msg = \`Hi \${user}, you have \${n} new \${n === 1 ? 'message' : 'messages'}\`;\n\nconst html = \`\n  <ul>\n    <li>multi-line</li>\n  </ul>\`;          // newlines are preserved\n\n// Tagged template: a function receives the pieces\nconst safe = (strings, ...vals) =>\n  strings.reduce((out, s, i) => out + s + (vals[i] !== undefined ? escapeHtml(vals[i]) : ''), '');\nsafe\`<p>\${userInput}</p>\`;\n\nString.raw\`C:\\new\\table\`;   // "C:\\new\\table" (no escape processing)` }],
      },
      {
        h: 'Reading & slicing',
        list: ['`length`, `s[i]`, `at(i)` (negative OK), `charAt`, `charCodeAt`, `codePointAt`.', '`slice(start, end)`: the one to use. Negative indexes count from the end.', '`substring(start, end)`: like slice but swaps arguments and treats negatives as 0.', '`substr` is deprecated.'],
        code: [{ t: 'slice in practice', src: `const s = 'JavaScript';\ns.slice(0, 4);   // "Java"\ns.slice(4);      // "Script"\ns.slice(-6);     // "Script"   last six\ns.slice(2, -2);  // "vaScri"\ns.at(-1);        // "t"\n\nconst file = 'report.final.pdf';\nfile.slice(file.lastIndexOf('.') + 1);  // "pdf"` }],
      },
      {
        h: 'Searching & testing',
        list: ['`includes(x)`, `startsWith(x)`, `endsWith(x)` → booleans.', '`indexOf(x)`, `lastIndexOf(x)` → index or `-1`.', '`search(regex)`, `match(regex)`, `matchAll(regex)` for patterns.', '`localeCompare`, `Intl.Collator` for correct text comparison and sorting.'],
        code: [{ t: 'Case-insensitive & locale-aware', src: `'Hello'.toLowerCase() === 'hello';        // true\n'ä'.localeCompare('z', 'de');             // -1  (ä sorts before z in German)\n['é', 'e', 'z', 'a'].sort();              // ['a','e','z','é']  (code-unit order)\n['é', 'e', 'z', 'a'].sort((a, b) => a.localeCompare(b)); // ['a','e','é','z']` }],
      },
      {
        h: 'Transforming',
        list: ['`toUpperCase`, `toLowerCase`, `trim`, `trimStart`, `trimEnd`.', '`replace(find, with)`: first match only for string patterns. `replaceAll`: all (ES2021). With a regex and `g` flag, `replace` replaces all too.', '`split(sep)` ↔ `array.join(sep)`.', '`padStart(n, fill)`, `padEnd`, `repeat(n)`, `concat`.', '`normalize()` for composed/decomposed accents, `isWellFormed()/toWellFormed()` (ES2024) for lone surrogates.'],
        code: [{ t: 'Everyday text recipes', src: `'  hello  '.trim();                           // "hello"\n'a-b-c'.split('-');                           // ['a','b','c']\n['a','b','c'].join('+');                      // "a+b+c"\n'7'.padStart(3, '0');                         // "007"\n'*'.repeat(5);                                // "*****"\n'The cat sat'.replaceAll('at', 'og');         // "The cog sog"\n'hello world'.replace(/\\b\\w/g, (c) => c.toUpperCase()); // "Hello World"\n\nconst title = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();\nconst reverse = (s) => [...s].reverse().join('');   // spread respects emoji\nconst isPalindrome = (s) => { const t = s.toLowerCase().replace(/[^a-z0-9]/g, ''); return t === [...t].reverse().join(''); };` }],
      },
      {
        h: 'Regular expressions in 60 seconds',
        p: ['A regex describes a text pattern. Create one with `/pattern/flags`. Flags: `g` (all matches), `i` (ignore case), `m` (multiline), `s` (dot matches newline), `u` (unicode), `y` (sticky), `d` (indices), `v` (unicode sets).'],
        code: [{ t: 'Common patterns', src: `/^\\d{3}-\\d{4}$/.test('555-1234');          // true: test() → boolean\n'a1b22c333'.match(/\\d+/g);                  // ['1','22','333']\nconst m = '2026-12-09'.match(/(?<y>\\d{4})-(?<m>\\d{2})-(?<d>\\d{2})/);\nm.groups.y;                                  // "2026"  (named groups, ES2018)\nfor (const x of 'a1b2'.matchAll(/[a-z](\\d)/g)) console.log(x[1]); // 1, 2\n'x'.replace(/(?<=\\$)\\d+/, 'N');              // lookbehind (ES2018)\n\nconst re = /a/g;\nre.test('aa'); re.test('aa'); re.test('aa'); // true true false  ← g keeps lastIndex!` }],
        trap: 'A regex with the `g` or `y` flag is **stateful** (`lastIndex`). Reusing one with `.test()` gives alternating results. Create a new regex or reset `lastIndex = 0`.',
      },
      {
        h: 'Unicode and emoji',
        p: ['`length` counts UTF-16 code units, so `"😀".length` is 2. Iterating with `for...of` or spread walks **code points**; `Intl.Segmenter` walks what users see as characters (grapheme clusters).'],
        code: [{ t: 'Length vs what you see', src: `'😀'.length;            // 2\n[...'😀'].length;       // 1\n'👨‍👩‍👧'.length;           // 8 (family emoji = several code points joined)\n[...new Intl.Segmenter().segment('👨‍👩‍👧')].length; // 1` }],
      },
    ],
    terms: [{ t: 'Immutable', d: 'Cannot be changed in place: methods return new strings.' }, { t: 'Template literal', d: 'Backtick string with ${expression} and multi-line support.' }, { t: 'Regex flag', d: 'Modifier after the pattern: g, i, m, s, u, y, d, v.' }, { t: 'Code point', d: 'One Unicode character; may be 2 UTF-16 units.' }],
    use: ['Template literals for any string with variables.', '`slice`, `includes`, `startsWith` for most text checks.'],
    watch: ['`replace` with a string only replaces the first match.', 'Building huge strings with `+=` in loops is fine in modern engines, but arrays + `join` is clearer for big data.', 'Sorting text with default `sort()` ignores locale.', 'Stateful `g` regexes.'],
    interview: [{ q: 'slice vs substring?', a: 'Both extract a part of a string. slice accepts negative indexes (counted from the end); substring treats negatives as 0 and swaps start/end if start > end.' }, { q: 'How do you reverse a string?', a: '`[...s].reverse().join("")`: spread splits by code point, reverse mutates the temporary array, join rebuilds the string.' }],
    quiz: [
      { q: "'banana'.replace('a', 'o') returns:", options: ['"bonono"', '"bonana"', '"banano"', '"bonan"'], answer: 1, why: 'With a string pattern, replace only substitutes the first match. Use replaceAll for every match.' },
      { q: 'What is "hello".slice(-3)?', options: ['"hel"', '"llo"', '"ell"', '""'], answer: 1, why: 'A negative start counts from the end: the last three characters, "llo".' },
    ],
  },

  /* ============================================================== 15 */
  {
    id: 'objects', cat: 'data', icon: '📦', title: 'Objects',
    tagline: 'Key-value bags: creating, copying, iterating and protecting them.',
    problem: 'Almost everything in JavaScript is an object. Knowing how to create, read, copy, iterate and freeze objects is the most-used skill after functions.',
    demos: ['destructure'],
    tryIt: ['Pick each destructuring preset and read the mapping on the right.', 'Notice what happens to missing keys and `undefined` items.', 'Try the Swap and Parameters presets.'],
    body: [
      {
        h: 'Creating and accessing',
        code: [{ t: 'Object literals, shorthand and computed keys', src: `const key = 'color';\nconst name = 'Asha';\nconst obj = {\n  name,                       // shorthand for name: name\n  age: 30,\n  [key]: 'blue',              // computed key → "color"\n  greet() { return 'Hi ' + this.name; },  // method shorthand\n  get initial() { return this.name[0]; }, // getter\n  'odd-key': 1,\n};\nobj.name;  obj['odd-key'];  obj[key];\nobj.address?.city;           // optional chaining, undefined instead of crash\n'age' in obj;                // true (checks the prototype chain too)\nObject.hasOwn(obj, 'age');   // true (own property only, ES2022)\ndelete obj.age;` }],
      },
      {
        h: 'Iterating: keys, values, entries',
        code: [{ t: 'The three views', src: `const prices = { apple: 1, pear: 2 };\nObject.keys(prices);     // ['apple','pear']\nObject.values(prices);   // [1, 2]\nObject.entries(prices);  // [['apple',1],['pear',2]]\n\nfor (const [k, v] of Object.entries(prices)) console.log(k, v);\nfor (const k in prices) { if (Object.hasOwn(prices, k)) {/* … */} } // for…in includes inherited keys!\n\n// Transform an object: entries → map → fromEntries\nObject.fromEntries(Object.entries(prices).map(([k, v]) => [k, v * 2]));\n// { apple: 2, pear: 4 }\n\n// Key order: integer-like keys ascending first, then strings in insertion order` }],
      },
      {
        h: 'Destructuring, spread and rest',
        p: ['**Destructuring** unpacks values into variables. **Spread** (`...`) expands; **rest** (`...`) collects. Same syntax, opposite direction: see the lab above.'],
        code: [{ t: 'Copy, merge, pick, omit', src: `const base = { a: 1, b: 2 };\nconst merged  = { ...base, b: 99, c: 3 };      // later keys win → {a:1,b:99,c:3}\nconst { b, ...omitB } = base;                  // omit b → omitB = {a:1}\nconst { a } = base;                            // pick\n\nfunction area({ w, h = w }) { return w * h; }  // destructure params\narea({ w: 3 });                                // 9` }],
      },
      {
        h: 'Property descriptors, freeze and seal',
        p: ['Every property has hidden flags: `writable`, `enumerable`, `configurable`. You can control them, and lock whole objects.'],
        code: [{ t: 'Protecting data', src: `const o = {};\nObject.defineProperty(o, 'id', { value: 7, writable: false, enumerable: false });\no.id = 8;           // ignored (TypeError in strict mode)\nObject.keys(o);     // []  (not enumerable)\n\nconst cfg = Object.freeze({ port: 80, nested: { x: 1 } });\ncfg.port = 1;       // ignored — frozen\ncfg.nested.x = 2;   // ✅ works! freeze is SHALLOW\nObject.isFrozen(cfg);\n\n// seal: can edit values but not add/remove keys; preventExtensions: no new keys` }],
      },
      {
        h: 'Comparing, cloning and JSON',
        code: [{ t: 'Equality and copies', src: `({}) === ({});                       // false: different references\nObject.is(NaN, NaN);                 // true\nconst deep = structuredClone(obj);   // handles Dates, Maps, Sets, cycles\nconst viaJson = JSON.parse(JSON.stringify(obj));  // loses undefined/functions/Dates (become strings)\n\n// Simple deep-equal for plain JSON data\nconst eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);   // key order matters!` }],
        trap: '`for...in` also walks **inherited** enumerable properties. Prefer `Object.keys/entries`, or guard with `Object.hasOwn`.',
      },
      {
        h: 'Maps, Sets and WeakMaps vs objects',
        p: ['Use a plain object for fixed-shape records. Use a **`Map`** when keys are not strings, when you add and remove many keys, or when you need guaranteed insertion order and `.size`. Use a **`Set`** for unique values. Details in the ES6 section.'],
      },
    ],
    terms: [{ t: 'Property', d: 'A key (string or symbol) with a value.' }, { t: 'Enumerable', d: 'Shows up in keys / for...in / spread.' }, { t: 'Shallow vs deep', d: 'Freeze/spread/assign copy only the top level.' }, { t: 'Destructuring', d: 'Unpacking values from objects/arrays into variables.' }],
    use: ['Spread for immutable updates.', '`Object.entries` + `fromEntries` to transform objects.', '`structuredClone` for deep copies.'],
    watch: ['Shared references: mutating "a copy" that is really the same object.', '`JSON` clone drops `undefined`, functions and dates.', '`Object.freeze` is shallow.', 'Prototype pollution: never merge untrusted JSON with `__proto__` keys.'],
    interview: [{ q: 'How do you deep clone an object?', a: '`structuredClone(obj)` (built-in). JSON.parse(JSON.stringify()) works for plain data but loses dates, undefined, functions, Maps/Sets. Libraries like lodash `cloneDeep` handle more cases.' }, { q: 'Object.freeze vs const?', a: 'const prevents rebinding the variable. freeze prevents changing the object\'s own properties (shallowly). They are independent.' }],
    quiz: [
      { q: 'const a = { x: { y: 1 } };\nconst b = { ...a };\nb.x.y = 2;\nconsole.log(a.x.y);', options: ['1', '2', 'undefined', 'It throws'], answer: 1, why: 'Spread is a shallow copy. a.x and b.x are the same nested object.' },
      { q: 'Which gives the value of `price` safely if `item` might be undefined?', options: ['item.price', 'item?.price', 'item&&&price', 'item::price'], answer: 1, why: 'Optional chaining `item?.price` returns undefined instead of throwing.' },
    ],
  },

  /* ============================================================== 16 */
  {
    id: 'prototypes', cat: 'oop', icon: '🧬', title: 'Prototypes & inheritance',
    tagline: 'Objects linked to objects: how JavaScript shares behaviour.',
    problem: 'JavaScript has no class-based inheritance underneath. Objects inherit directly from other objects through a hidden link. `class` is just a nicer way to set that link up.',
    demos: ['proto'],
    tryIt: ['Follow `dog.eats`: not on dog, found on animal.', 'Follow `dog.fly`: watch the lookup walk all the way to `null`.', 'Notice assignment (`dog.barks = true`) writes on dog itself.'],
    body: [
      {
        h: 'The prototype chain',
        p: ['Every object has an internal link, **`[[Prototype]]`** (read it with `Object.getPrototypeOf(obj)`; `obj.__proto__` is the legacy accessor), pointing to another object or `null`. When you read `obj.prop`, JS looks on `obj`; if missing, on its prototype; then *its* prototype… until it finds the property or reaches `null` (→ `undefined`). That list of links is the **prototype chain**. Methods you call on every array (`map`) and string (`slice`) live on `Array.prototype` and `String.prototype`.'],
        code: [{ t: 'Walk the chain', src: `const arr = [1, 2];\nObject.getPrototypeOf(arr) === Array.prototype;            // true\nObject.getPrototypeOf(Array.prototype) === Object.prototype;// true\nObject.getPrototypeOf(Object.prototype);                    // null  ← end\n\narr.map;                // found on Array.prototype\narr.hasOwnProperty;     // found on Object.prototype\narr.hasOwnProperty('map'); // false: map is inherited, not own\n\nconst animal = { eats: true, walk() { return 'walking'; } };\nconst dog = Object.create(animal);   // dog's prototype IS animal\ndog.barks = true;\ndog.walk();                          // "walking": inherited` }],
      },
      {
        h: 'Reads walk up, writes stay local',
        p: ['Assigning to a property **always creates/updates it on the object itself** (unless a setter is inherited). So a child can *shadow* a parent\'s property without changing the parent. That is why sharing methods through a prototype is memory-efficient: one function, many objects.'],
        code: [{ t: 'Shadowing', src: `const parent = { color: 'red' };\nconst child = Object.create(parent);\nchild.color = 'blue';          // creates an OWN property on child\nparent.color;                  // "red"  (untouched)\ndelete child.color;\nchild.color;                   // "red"  → inherited again\n\n// Danger: shared mutable objects on a prototype\nconst proto = { tags: [] };\nconst a = Object.create(proto), b = Object.create(proto);\na.tags.push('x');\nb.tags;                        // ['x']  😱 same array` }],
      },
      {
        h: 'Constructor functions and `new` (the pre-class way)',
        p: ['`new F(args)` does four things: (1) creates an empty object, (2) links its `[[Prototype]]` to `F.prototype`, (3) runs `F` with `this` = that object, (4) returns it (unless F returns another object).'],
        code: [{ t: 'Constructor + prototype methods', src: `function Person(name) {\n  this.name = name;               // own property: per instance\n}\nPerson.prototype.hello = function () {   // shared method: ONE copy\n  return 'Hi, I am ' + this.name;\n};\nconst p = new Person('Asha');\np.hello();                         // "Hi, I am Asha"\np instanceof Person;               // true (is Person.prototype on p's chain?)\np.constructor === Person;          // true\n\n// Inheritance by hand\nfunction Student(name, school) { Person.call(this, name); this.school = school; }\nStudent.prototype = Object.create(Person.prototype);\nStudent.prototype.constructor = Student;` }],
      },
      {
        h: 'Prototype-related tools',
        list: ['`Object.create(proto, descriptors?)`: make an object with a chosen prototype (`Object.create(null)` = a truly empty dictionary).', '`Object.getPrototypeOf(o)` / `Object.setPrototypeOf(o, p)` (setting is slow, avoid).', '`obj instanceof F`: is `F.prototype` anywhere on the chain?', '`F.prototype.isPrototypeOf(obj)`, `Object.hasOwn(obj, k)`: own vs inherited.', 'Never extend built-in prototypes (`Array.prototype.myFn = …`) in shared code: it can break other libraries.'],
        trap: '`__proto__` as a key in untrusted JSON merged into objects can pollute `Object.prototype` (prototype pollution). Use `Object.create(null)`, `Map`, or validate keys.',
      },
    ],
    terms: [{ t: '[[Prototype]]', d: 'The hidden link from an object to its prototype.' }, { t: 'Prototype chain', d: 'The sequence of links followed for property lookup.' }, { t: 'F.prototype', d: 'The object that becomes the prototype of instances made by `new F`.' }, { t: 'Own property', d: 'Defined directly on the object, not inherited.' }, { t: 'Shadowing', d: 'An own property hiding an inherited one.' }],
    use: ['Understanding how classes, built-ins and instanceof work.', '`Object.create(null)` dictionaries without inherited keys.'],
    watch: ['Putting mutable data (arrays/objects) on a shared prototype.', 'Confusing `__proto__` (an object\'s link) with `prototype` (a property of constructor functions).', 'Modifying built-in prototypes.'],
    interview: [{ q: 'What is the difference between __proto__ and prototype?', a: '`prototype` is a property of constructor functions: the object used as the [[Prototype]] of instances created with `new`. `__proto__` (or Object.getPrototypeOf) is every object\'s actual link to its prototype.' }, { q: 'How does inheritance work in JS?', a: 'Through the prototype chain: property lookups that fail on an object continue on its prototype, and so on until null. Classes are syntax sugar over this mechanism.' }],
    quiz: [
      { q: 'const a = { x: 1 }; const b = Object.create(a); b.x = 2;\nconsole.log(a.x, b.x);', options: ['2 2', '1 2', '1 1', '2 1'], answer: 1, why: 'Assignment creates an own property on b; a is untouched.' },
      { q: 'What is at the very end of every prototype chain?', options: ['Object', 'Function.prototype', 'null', 'undefined'], answer: 2, why: 'Object.prototype\'s own prototype is null, which terminates lookups.' },
    ],
  },

  /* ============================================================== 17 */
  {
    id: 'classes', cat: 'oop', icon: '🏛️', title: 'Classes',
    tagline: 'Modern syntax for constructors, inheritance, private fields and more.',
    problem: 'Constructor functions plus manual prototype wiring were verbose and easy to get wrong. ES6 `class` gives a clean syntax over the same prototype machinery, and ES2022 added real private members.',
    demos: ['new'],
    tryIt: ['Watch `speak` sit once on **Dog.prototype** while `name` is an own property of each instance.', 'See the 3 steps of `new` in order.', 'Notice `d.speak()` is found by climbing the chain.'],
    body: [
      {
        h: 'A complete class tour',
        code: [{ t: 'Fields, private members, static, accessors', src: `class BankAccount {\n  static bankName = 'JS Bank';          // belongs to the class\n  #balance = 0;                         // truly private (ES2022)\n  owner;                                // public field\n\n  constructor(owner, initial = 0) {\n    this.owner = owner;\n    this.#balance = initial;\n  }\n  deposit(n) {\n    if (n <= 0) throw new RangeError('amount must be positive');\n    this.#balance += n;\n    return this;                        // chainable\n  }\n  get balance() { return this.#balance; }   // read-only accessor\n  #audit() { /* private method */ }\n  static open(owner) { return new BankAccount(owner, 10); }\n  toString() { return \`\${this.owner}: \${this.#balance}\`; }\n  static { /* static init block (ES2022) */ }\n}\n\nconst acct = BankAccount.open('Asha').deposit(5);\nacct.balance;          // 15\n// acct.#balance;      // ❌ SyntaxError: private field\nBankAccount.bankName;  // "JS Bank"` }],
        list: ['The `constructor` runs on `new`. A class without one gets an empty default constructor.', 'Methods go on the prototype (shared). Class **fields** (`name = value`) become own properties of each instance.', '`#private` fields/methods are enforced by the language, not just convention (`_underscore`).', '`static` members live on the class itself, not on instances.', '`get`/`set` define accessor properties.'],
      },
      {
        h: 'Inheritance: extends and super',
        code: [{ t: 'Subclassing', src: `class Animal {\n  constructor(name) { this.name = name; }\n  speak() { return \`\${this.name} makes a sound\`; }\n}\nclass Dog extends Animal {\n  constructor(name, breed) {\n    super(name);               // MUST come before using this\n    this.breed = breed;\n  }\n  speak() {                    // override\n    return super.speak() + ' — Woof!';   // call the parent version\n  }\n}\nconst d = new Dog('Rex', 'Lab');\nd.speak();                      // "Rex makes a sound — Woof!"\nd instanceof Dog && d instanceof Animal;   // true\nObject.getPrototypeOf(Dog) === Animal;     // true (static inheritance too)\n\n// Extend built-ins\nclass Stack extends Array {\n  peek() { return this.at(-1); }\n}` }],
        trap: 'In a subclass constructor you **must call `super()` before touching `this`**, otherwise `ReferenceError: Must call super constructor`.',
      },
      {
        h: 'Classes are syntax sugar … with a few real differences',
        list: ['Under the hood a class **is** a constructor function with `prototype` methods: `typeof Dog === "function"`.', 'Class declarations are **not hoisted for use** (TDZ).', 'Class bodies run in **strict mode**.', 'Calling a class without `new` throws a TypeError.', 'Class methods are **non-enumerable**.', 'Private fields and `static` blocks cannot be emulated by plain prototypes.'],
        code: [{ t: 'The same thing without class', src: `function Animal(name) { this.name = name; }\nAnimal.prototype.speak = function () { return this.name + ' makes a sound'; };\n// …is almost exactly what 'class Animal' creates.` }],
      },
      {
        h: 'Composition and mixins: avoiding deep hierarchies',
        p: ['Deep inheritance trees get brittle. Prefer **composition**: build objects from small pieces ("has-a" instead of "is-a"). Mixins add capabilities to a class without extra inheritance levels.'],
        code: [{ t: 'Mixins and composition', src: `const Serializable = (Base) => class extends Base {\n  serialize() { return JSON.stringify(this); }\n};\nconst Timestamped = (Base) => class extends Base {\n  createdAt = new Date().toISOString();\n};\nclass User { constructor(name) { this.name = name; } }\nclass SmartUser extends Timestamped(Serializable(User)) {}\nnew SmartUser('Asha').serialize();\n\n// Composition: inject behaviours\nclass Notifier { constructor(sender) { this.sender = sender; } notify(msg) { this.sender.send(msg); } }` }],
      },
      {
        h: 'Checking and Symbol-based protocols',
        code: [{ t: 'Iterators and custom conversions', src: `class Range {\n  constructor(a, b) { this.a = a; this.b = b; }\n  *[Symbol.iterator]() { for (let i = this.a; i <= this.b; i++) yield i; }  // for…of works\n  [Symbol.toPrimitive](hint) { return hint === 'string' ? \`\${this.a}..\${this.b}\` : this.b - this.a; }\n}\n[...new Range(1, 4)];        // [1, 2, 3, 4]\n\`\${new Range(1, 4)}\`;        // "1..4"\n+new Range(1, 4);            // 3\n\n// Inside a class body, \`#x in obj\` is a brand check for private fields (ES2022)` }],
      },
    ],
    terms: [{ t: 'class', d: 'Syntax for constructor + prototype methods.' }, { t: 'extends / super', d: 'Inheritance and calling the parent.' }, { t: '#private', d: 'Language-enforced private field/method.' }, { t: 'static', d: 'Member of the class itself.' }, { t: 'Mixin', d: 'A function that adds behaviour to a base class.' }],
    use: ['Modelling entities with state + behaviour.', 'Framework requirements (Custom Elements, error subclasses).'],
    watch: ['Calling `super()` too late.', 'Passing methods as callbacks without binding.', 'Deep inheritance hierarchies: prefer composition.', 'Class fields defined as arrow functions create one function per instance.'],
    interview: [{ q: 'Are JS classes real classes?', a: 'They are syntax over prototypes: a class is a function whose prototype holds the methods and `extends` sets up the prototype chain. They add features like private fields, static blocks and enforced `new`.' }, { q: 'What is the difference between a method and an arrow-function field?', a: 'A method lives once on the prototype; an arrow-function field is created per instance (more memory) but keeps `this` bound automatically.' }],
    quiz: [
      { q: 'class A { #x = 1; }\nconst a = new A();\nconsole.log(a.#x);\n\nWhat happens?', options: ['Logs 1', 'Logs undefined', 'SyntaxError', 'Logs null'], answer: 2, why: 'Private fields can only be accessed inside the class body. Outside it is a SyntaxError.' },
      { q: 'In a derived class constructor, when must super() be called?', options: ['After using this', 'Before using this', 'Never', 'Only for static methods'], answer: 1, why: 'The parent constructor creates `this`. Using it before super() throws a ReferenceError.' },
    ],
  },

  /* ============================================================== 18 */
  {
    id: 'dom', cat: 'browser', icon: '🌐', title: 'DOM & events',
    tagline: 'Select, change and react: how JS controls a web page.',
    problem: 'In the browser, JavaScript\'s main job is to react to users and change the page. The DOM is the live tree of the page; events are how it tells you something happened.',
    demos: ['bubbling'],
    tryIt: ['Click the inner button and read the order of handlers.', 'Tick **capture** on outer and see it fire first.', 'Tick **stopPropagation** on middle and watch outer go quiet.'],
    body: [
      {
        h: 'The DOM tree',
        p: ['The browser parses HTML into a tree of **nodes** (elements, text, comments) called the **Document Object Model**. `document` is the root; every element is a JS object with properties and methods. Changing those objects changes the page.'],
        code: [{ t: 'Select, read, change, create', src: `const btn  = document.querySelector('#save');           // first match (CSS selector)\nconst rows = document.querySelectorAll('.row');         // static NodeList\n[...rows].forEach((r) => r.classList.toggle('active'));\n\nbtn.textContent = 'Saving…';          // safe: text only\nbtn.setAttribute('disabled', '');\nbtn.dataset.id = '42';                // <button data-id="42">\nbtn.style.opacity = 0.5;              // prefer toggling CSS classes\n\nconst li = document.createElement('li');\nli.textContent = 'New item';\ndocument.querySelector('ul').append(li);\nli.remove();\n\n// innerHTML parses HTML: dangerous with user input (XSS)!\nel.innerHTML = userInput;   // ❌\nel.textContent = userInput; // ✅` }],
      },
      {
        h: 'Events and listeners',
        code: [{ t: 'addEventListener', src: `function onClick(e) {\n  e.preventDefault();             // stop default action (link navigation, form submit)\n  console.log(e.type, e.target, e.currentTarget);\n}\nbtn.addEventListener('click', onClick);\nbtn.addEventListener('click', onClick, { once: true });   // auto-remove\nbtn.removeEventListener('click', onClick);                // needs the SAME function reference\n\n// Cleaner removal with AbortController\nconst ctrl = new AbortController();\nwindow.addEventListener('resize', onResize, { signal: ctrl.signal });\nctrl.abort();   // removes it\n\n// passive listeners improve scroll performance\ndocument.addEventListener('touchstart', onTouch, { passive: true });` }],
        list: ['`e.target`: the element actually clicked. `e.currentTarget`: the element the listener is attached to.', '`preventDefault()` cancels the browser\'s default behaviour; `stopPropagation()` stops the event travelling further.'],
      },
      {
        h: 'Capturing, bubbling and event delegation',
        p: ['An event goes **down** the tree from `window` to the target (capture), fires on the target, then **bubbles up** again. Because it bubbles, one listener on a parent can handle clicks for **all** children, including ones added later: **event delegation**.'],
        code: [{ t: 'One listener for a thousand rows', src: `// ❌ a listener per item: heavy, and new items get none\ndocument.querySelectorAll('li').forEach((li) => li.addEventListener('click', handle));\n\n// ✅ delegate: one listener on the parent\ndocument.querySelector('ul').addEventListener('click', (e) => {\n  const li = e.target.closest('li');       // climb to the item\n  if (!li || !e.currentTarget.contains(li)) return;\n  console.log('clicked', li.dataset.id);\n});` }],
      },
      {
        h: 'Performance and the render loop',
        list: ['Reading layout (`offsetHeight`) after writing styles forces a **reflow**; batch reads, then writes.', 'Use `requestAnimationFrame` for visual updates; `requestIdleCallback` for low-priority work.', '**Debounce** `input`/`resize`, **throttle** `scroll`.', 'Use `DocumentFragment` or build HTML once instead of appending in a loop.', '`IntersectionObserver` (lazy loading, infinite scroll) and `ResizeObserver` beat polling scroll events.'],
        code: [{ t: 'Observers', src: `const io = new IntersectionObserver((entries) => {\n  for (const e of entries) if (e.isIntersecting) { e.target.src = e.target.dataset.src; io.unobserve(e.target); }\n});\ndocument.querySelectorAll('img[data-src]').forEach((img) => io.observe(img));` }],
      },
      {
        h: 'Web storage and fetch in a nutshell',
        code: [{ t: 'Persist and request', src: `localStorage.setItem('theme', 'dark');          // strings only, ~5 MB, survives restarts\nJSON.parse(localStorage.getItem('prefs') ?? '{}');\nsessionStorage;                                  // per tab\n\nconst res = await fetch('/api/items', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({ name: 'x' }),\n});\nif (!res.ok) throw new Error(res.status);\nconst data = await res.json();` }],
        trap: 'Never store secrets or auth tokens in `localStorage` if XSS is a concern: any script on the page can read it.',
      },
    ],
    terms: [{ t: 'DOM', d: 'Live tree of the page that JS can read and change.' }, { t: 'Bubbling', d: 'Event travels from target up through ancestors.' }, { t: 'Capturing', d: 'Event travels from window down to the target first.' }, { t: 'Delegation', d: 'One parent listener handling events from many children.' }, { t: 'XSS', d: 'Cross-site scripting: injecting script via unescaped HTML.' }],
    use: ['Event delegation for lists and tables.', '`textContent` / `classList` / `dataset` for safe, clean updates.'],
    watch: ['`innerHTML` with user data (XSS).', 'Forgetting to remove listeners (memory leaks in SPAs).', 'Layout thrashing in loops.', '`removeEventListener` with a different function instance.'],
    interview: [{ q: 'What is event delegation?', a: 'Attaching one listener to a common ancestor and using event.target to find which child triggered it. It saves memory and works for dynamically added elements, thanks to event bubbling.' }, { q: 'target vs currentTarget?', a: 'target is the element that originated the event; currentTarget is the element whose listener is currently running.' }],
    quiz: [
      { q: 'A click on a child button also triggers the parent\'s click handler. This is called:', options: ['Capturing', 'Bubbling', 'Hoisting', 'Delegation only'], answer: 1, why: 'Events bubble from the target up through its ancestors by default.' },
      { q: 'Safest way to put user-typed text into the page?', options: ['el.innerHTML = text', 'el.textContent = text', 'document.write(text)', 'eval(text)'], answer: 1, why: 'textContent inserts plain text, so scripts in it are never parsed or executed.' },
    ],
  },

  /* ============================================================== 19 */
  {
    id: 'builtins', cat: 'browser', icon: '🧰', title: 'Numbers, dates, JSON & Intl',
    tagline: 'The built-in toolbox you will reach for every week.',
    problem: 'Money maths, dates and JSON look easy and hide classic bugs. A few rules prevent most of them.',
    demos: [],
    tryIt: [],
    body: [
      {
        h: 'Numbers and Math',
        code: [{ t: 'Floats, rounding and safe maths', src: `0.1 + 0.2;                        // 0.30000000000000004\n(0.1 + 0.2).toFixed(2);           // "0.30"  (a string!)\nMath.round(1.005 * 100) / 100;    // 1 (float error); store money in cents instead\nNumber.isInteger(5.0);            // true\nNumber.isNaN('abc');              // false  (global isNaN('abc') is true: avoid)\nNumber.EPSILON;                   // tolerance for comparing floats\nMath.abs(a - b) < Number.EPSILON; // "equal enough"\n\nMath.floor(-1.5); // -2   Math.trunc(-1.5); // -1   Math.round(2.5); // 3   Math.ceil(1.1); // 2\nMath.max(); // -Infinity   Math.min(...[]); // Infinity\nMath.random();                    // [0, 1)  NOT cryptographically secure\ncrypto.randomUUID();              // secure unique id\n\nconst randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;\n\n9007199254740993;                 // 9007199254740992  (precision lost)\n9007199254740993n;                // BigInt: exact\n1_000_000;                        // numeric separator (ES2021)\n5 / 0; // Infinity   0 / 0; // NaN   10 % 3; // 1   2 ** 10; // 1024` }],
      },
      {
        h: 'JSON',
        code: [{ t: 'parse and stringify', src: `const json = JSON.stringify({ a: 1, d: new Date(0), u: undefined, f() {}, n: null }, null, 2);\n// { "a": 1, "d": "1970-01-01T00:00:00.000Z", "n": null }  ← undefined & functions dropped\n\nJSON.parse('{"a":1}');                 // { a: 1 }\nJSON.parse('{a:1}');                   // ❌ SyntaxError (keys need double quotes)\n\n// replacer and reviver\nJSON.stringify(user, ['id', 'name']);               // whitelist keys\nJSON.parse(text, (k, v) => (k === 'when' ? new Date(v) : v));\n\n// custom serialisation\nclass P { constructor(n) { this.n = n; } toJSON() { return { name: this.n }; } }\nJSON.stringify(new P('x'));            // '{"name":"x"}'\n\n// circular reference → TypeError; use structuredClone or a replacer` }],
        trap: 'Always wrap `JSON.parse` of external data in `try/catch`. Never `eval` JSON.',
      },
      {
        h: 'Dates (and why Temporal is coming)',
        code: [{ t: 'Date essentials and traps', src: `const now = new Date();\nconst d = new Date('2026-12-09T10:30:00Z');   // ISO strings with Z or offset are reliable\nd.toISOString();               // "2026-12-09T10:30:00.000Z"\nd.getTime();  Date.now();      // ms since 1970-01-01 UTC\n\nnew Date(2026, 0, 31);         // ⚠️ months are 0-based: January!\nnew Date('2026-12-09');        // parsed as UTC midnight, but...\nnew Date('2026/12/09');        // ...parsed as LOCAL time (inconsistent)\n\nconst addDays = (date, n) => new Date(date.getTime() + n * 864e5); // ignores DST!\nconst diffDays = (a, b) => Math.round((b - a) / 864e5);\n\n// Format with Intl, not manual string building\nnew Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(d);\n\n// Temporal (stage 4, rolling out): immutable, time-zone aware, 1-based months\n// Temporal.PlainDate.from('2026-12-09').add({ days: 30 })` }],
      },
      {
        h: 'Intl: formatting for humans',
        code: [{ t: 'Numbers, currencies, plurals, lists', src: `new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(1234567.8);\n// "₹12,34,567.80"\nnew Intl.NumberFormat('en', { notation: 'compact' }).format(1_500_000); // "1.5M"\nnew Intl.PluralRules('en').select(1);    // "one"\nnew Intl.RelativeTimeFormat('en').format(-3, 'day'); // "3 days ago"\nnew Intl.ListFormat('en').format(['a', 'b', 'c']);   // "a, b, and c"\n['ä', 'a', 'z'].sort(new Intl.Collator('de').compare);` }],
      },
      {
        h: 'Timers, microtasks and other globals',
        list: ['`setTimeout/clearTimeout`, `setInterval/clearInterval` (drift! prefer chained timeouts), `requestAnimationFrame`, `queueMicrotask`.', '`structuredClone`, `crypto.randomUUID()`, `URL` / `URLSearchParams`, `TextEncoder`, `AbortController`, `performance.now()`.', '`globalThis` is the same everywhere (window, self, global).'],
        code: [{ t: 'URL and query strings', src: `const u = new URL('https://shop.dev/search?q=js&page=2');\nu.searchParams.get('q');                    // "js"\nu.searchParams.set('page', 3);\nu.toString();                               // "https://shop.dev/search?q=js&page=3"\nObject.fromEntries(new URLSearchParams('a=1&b=2'));  // { a: '1', b: '2' }` }],
      },
    ],
    terms: [{ t: 'IEEE-754', d: 'The binary floating-point format all JS numbers use.' }, { t: 'BigInt', d: 'Arbitrary-precision integers: 123n.' }, { t: 'ISO 8601', d: 'The safe date string format: 2026-12-09T10:30:00Z.' }, { t: 'Intl', d: 'Built-in internationalisation: numbers, dates, plurals, collation.' }],
    use: ['Cents (integers) for money, `Intl.NumberFormat` for display.', 'ISO strings and UTC timestamps for storage and APIs.'],
    watch: ['Float equality (`0.1 + 0.2 === 0.3`).', '0-based months in `new Date(y, m, d)`.', 'Adding days across DST changes.', '`JSON.stringify` silently dropping `undefined`.'],
    interview: [{ q: 'Why is 0.1 + 0.2 !== 0.3?', a: 'Numbers are binary floating point; 0.1 and 0.2 cannot be represented exactly, so the sum is 0.30000000000000004. Compare with a tolerance or use integers/decimal libraries.' }],
    quiz: [
      { q: 'What does JSON.stringify({ a: undefined, b: () => 1, c: null }) return?', options: ['{"a":undefined,"c":null}', '{"c":null}', '{}', '{"a":null,"b":null,"c":null}'], answer: 1, why: 'undefined and function values are omitted from objects; null is kept.' },
      { q: 'new Date(2026, 1, 1) is which month?', options: ['January', 'February', 'March', 'It throws'], answer: 1, why: 'Months are zero-based: 0 = January, 1 = February.' },
    ],
  },

  /* ============================================================== 20 */
  {
    id: 'gotchas', cat: 'browser', icon: '🧯', title: 'Common gotchas & interview traps',
    tagline: 'The twenty things that bite everyone once.',
    problem: 'These are the questions interviewers love and the bugs reviewers catch. Each one is a lesson from earlier, in one place.',
    demos: [],
    tryIt: [],
    body: [
      {
        h: 'Predict, then check',
        code: [
          { t: 'Values and coercion', src: `[] + [];             // ""\n[] + {};             // "[object Object]"\n[1, 2, 3] + [4];     // "1,24"\n'b' + 'a' + +'a' + 'a'; // "baNaNa"\ntypeof NaN;          // "number"\n0.1 + 0.2 === 0.3;   // false\n[10, 9, 1].sort();   // [1, 10, 9]\nparseInt('08px');    // 8\n['1', '2', '3'].map(parseInt);   // [1, NaN, NaN]  (map passes the index as radix!)\n['1', '2', '3'].map(Number);     // [1, 2, 3]\nnull >= 0;           // true (but null > 0 false, null == 0 false)` },
          { t: 'Scope, this and async', src: `var a = 1; (function () { console.log(a); var a = 2; })();   // undefined (hoisting)\nfor (var i = 0; i < 3; i++) setTimeout(() => console.log(i));    // 3 3 3\nconst o = { f() { return () => this; } };  o.f()() === o;       // true (arrow keeps this)\nconst { f } = o; f();                       // this is lost\n\n[1, 2, 3].forEach(async (n) => { await 0; console.log(n); });\nconsole.log('end');   // end 1 2 3 — forEach did not wait\n\nPromise.resolve().then(() => console.log('micro'));\nsetTimeout(() => console.log('macro'));   // micro, macro` },
        ],
      },
      {
        h: 'Performance and memory',
        list: ['**Leaks**: forgotten listeners/intervals, closures holding big data, detached DOM nodes, ever-growing caches (use `WeakMap`/`WeakRef` or size limits).', '**Garbage collection** is automatic (mark-and-sweep): objects unreachable from roots are freed. You cannot (and should not) force it.', '**Avoid**: giant synchronous loops on the main thread, repeated `array.shift()` on large arrays, layout thrashing, `JSON.parse(JSON.stringify())` on hot paths.', '**Prefer**: `Map`/`Set` for lookups (O(1)) over `array.includes` in loops (O(n²)), `for...of` for early exit, Web Workers for CPU work, lazy loading.'],
        code: [{ t: 'O(n²) → O(n)', src: `// ❌ includes() scans the array every time\nconst dup = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);\n// ✅ one pass with a Set\nconst dup2 = (arr) => { const seen = new Set(); return arr.filter((x) => (seen.has(x) ? true : (seen.add(x), false))); };` }],
      },
      {
        h: 'A professional checklist',
        list: ['Use `"use strict"` (modules and classes already are strict).', '`===`, `const` first, `let` when needed, never `var`.', 'Handle every promise (await it or `.catch`).', 'Do not mutate arguments or shared state; copy then change.', 'Validate untrusted input; escape output (`textContent`).', 'Use `?.` and `??` instead of long `&&` chains and `||` defaults.', 'Name callbacks and small functions; keep functions short and pure where possible.', 'Lint (ESLint) and format (Prettier); add types with TypeScript or JSDoc for larger code bases.'],
      },
    ],
    terms: [{ t: 'Garbage collection', d: 'Automatic freeing of unreachable memory.' }, { t: 'Memory leak', d: 'Memory kept alive by forgotten references.' }, { t: 'Strict mode', d: '`"use strict"`: turns silent mistakes into errors.' }],
    use: ['Reviewing code and prepping for interviews.'],
    watch: ['`map(parseInt)`.', 'Async callbacks inside `forEach`.', 'Silent coercion everywhere.'],
    interview: [{ q: 'What is a memory leak in JS and how do you find one?', a: 'Memory that stays reachable though no longer needed (listeners, timers, closures, caches). Use the browser DevTools Memory tab: take heap snapshots, compare, and inspect retainers.' }],
    quiz: [
      { q: "['1','2','3'].map(parseInt) returns:", options: ['[1, 2, 3]', '[1, NaN, NaN]', '[NaN, NaN, NaN]', '[0, 1, 2]'], answer: 1, why: 'map passes (item, index): parseInt("2", 1) and parseInt("3", 2) are NaN because the radix is invalid for those digits.' },
      { q: 'Which structure gives O(1) membership tests?', options: ['Array.includes', 'Set.has', 'Array.indexOf', 'String.includes'], answer: 1, why: 'Set (hash-based) lookups are constant time on average.' },
    ],
  },
];
