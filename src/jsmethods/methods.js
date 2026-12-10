// Animation frames for the JS Methods section.
// A frame = { a: cells, b: cells|null, bLabel, note }
// A cell  = { k: stable key (so it can glide between frames), t: text, s: status }
// status: '' idle · 'active' being looked at · 'keep' kept/found · 'drop' removed/rejected · 'new' newly created · 'dim' skipped

const show = (v) => (v === ' ' ? '␣' : String(v));
const cells = (arr, p = 'a') => arr.map((t, i) => ({ k: p + i, t: show(t), s: '' }));
// copy of cells with statuses applied by index: st(list, {0:'active', 2:'keep'})
const st = (list, map = {}) => list.map((c, i) => ({ ...c, s: map[i] || '' }));
const F = (a, note, b = null, bLabel = '') => ({ a, b, bLabel, note });

/* ============================== ARRAY ============================== */

const fruit = ['🍎', '🍌', '🍇'];
const nums = [3, 1, 4, 2];

export const ARRAY_METHODS = [
  {
    id: 'push', name: 'push()', sig: 'arr.push(item)', tag: 'adds',
    mutates: true,
    what: 'Adds one or more items to the END of the array.',
    code: "const fruit = ['🍎', '🍌'];\nconst len = fruit.push('🍇');\n// fruit → ['🍎','🍌','🍇']\n// len   → 3",
    tip: 'Returns the NEW LENGTH, not the array. Changes the original.',
    frames: () => {
      const base = cells(['🍎', '🍌']);
      const grown = [...base, { k: 'n', t: '🍇', s: 'new' }];
      return [
        F(base, 'We start with two fruits.'),
        F(grown, "push('🍇') puts the new item at the END.", null),
        F(st(grown), 'The array is now longer. push returns the new length: 3.', [{ k: 'r', t: '3', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'pop', name: 'pop()', sig: 'arr.pop()', tag: 'removes',
    mutates: true,
    what: 'Removes the LAST item and gives it back to you.',
    code: "const fruit = ['🍎', '🍌', '🍇'];\nconst last = fruit.pop();\n// fruit → ['🍎','🍌']\n// last  → '🍇'",
    tip: 'Think of a stack of plates: pop takes the top one.',
    frames: () => {
      const a = cells(fruit);
      return [
        F(a, 'Three fruits in the array.'),
        F(st(a, { 2: 'drop' }), 'pop() grabs the LAST item.'),
        F(a.slice(0, 2), 'The array shrinks by one…', [{ k: 'r', t: '🍇', s: 'keep' }], 'returns'),
        F(a.slice(0, 2), '…and the removed item is returned to you.', [{ k: 'r', t: '🍇', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'shift', name: 'shift()', sig: 'arr.shift()', tag: 'removes',
    mutates: true,
    what: 'Removes the FIRST item. Everything else slides one place left.',
    code: "const q = ['🍎', '🍌', '🍇'];\nconst first = q.shift();\n// q     → ['🍌','🍇']\n// first → '🍎'",
    tip: 'Like the front of a queue. Slower than pop on huge arrays because every item moves.',
    frames: () => {
      const a = cells(fruit);
      return [
        F(a, 'A queue of three.'),
        F(st(a, { 0: 'drop' }), 'shift() takes the FIRST item.'),
        F(a.slice(1), 'The others slide left to fill the gap.', [{ k: 'r', t: '🍎', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'unshift', name: 'unshift()', sig: 'arr.unshift(item)', tag: 'adds',
    mutates: true,
    what: 'Adds items to the FRONT. Everything else slides right.',
    code: "const q = ['🍌', '🍇'];\nq.unshift('🍎');\n// q → ['🍎','🍌','🍇']",
    tip: 'The opposite of shift(). Also returns the new length.',
    frames: () => {
      const base = cells(['🍌', '🍇'], 'a');
      return [
        F(base, 'Two items.'),
        F([{ k: 'n', t: '🍎', s: 'new' }, ...base], "unshift('🍎') inserts at the FRONT; the rest shift right."),
        F(st([{ k: 'n', t: '🍎' }, ...base]), 'Done. The original array was changed.'),
      ];
    },
  },
  {
    id: 'slice', name: 'slice()', sig: 'arr.slice(start, end)', tag: 'copies',
    mutates: false,
    what: 'Copies a piece of the array into a NEW array. `end` is not included.',
    code: "const a = ['A','B','C','D','E'];\nconst part = a.slice(1, 3);\n// part → ['B','C']\n// a    → unchanged",
    tip: 'Safe: never changes the original. slice() with no args makes a shallow copy.',
    frames: () => {
      const a = cells(['A', 'B', 'C', 'D', 'E']);
      return [
        F(a, 'slice(1, 3): start at index 1, stop BEFORE index 3.'),
        F(st(a, { 1: 'keep', 2: 'keep' }), 'Indexes 1 and 2 are selected.'),
        F(st(a, { 1: 'keep', 2: 'keep' }), 'They are copied into a brand-new array.', [{ k: 'b1', t: 'B', s: 'new' }, { k: 'b2', t: 'C', s: 'new' }], 'new array'),
        F(st(a), 'The original is untouched.', [{ k: 'b1', t: 'B' }, { k: 'b2', t: 'C' }], 'new array'),
      ];
    },
  },
  {
    id: 'splice', name: 'splice()', sig: 'arr.splice(start, count, ...items)', tag: 'edits',
    mutates: true,
    what: 'Cuts out items and/or inserts new ones, right inside the original array.',
    code: "const a = ['A','B','C','D'];\nconst gone = a.splice(1, 2, 'X');\n// a    → ['A','X','D']\n// gone → ['B','C']",
    tip: 'The Swiss-army knife: remove, insert or replace. Don’t confuse with slice!',
    frames: () => {
      const a = cells(['A', 'B', 'C', 'D']);
      return [
        F(a, "splice(1, 2, 'X'): at index 1, remove 2 items, insert 'X'."),
        F(st(a, { 1: 'drop', 2: 'drop' }), 'B and C are cut out.'),
        F([a[0], { k: 'n', t: 'X', s: 'new' }, a[3]], "'X' is dropped into the gap. The ORIGINAL array changed.", [{ k: 'a1', t: 'B', s: 'keep' }, { k: 'a2', t: 'C', s: 'keep' }], 'returns removed'),
      ];
    },
  },
  {
    id: 'concat', name: 'concat()', sig: 'a.concat(b)', tag: 'combines',
    mutates: false,
    what: 'Joins arrays together and returns a NEW array.',
    code: "const a = [1, 2];\nconst b = [3, 4];\nconst c = a.concat(b);\n// c → [1,2,3,4]",
    tip: 'Modern alternative: [...a, ...b].',
    frames: () => {
      const a = [{ k: 'a0', t: '1', s: '' }, { k: 'a1', t: '2', s: '' }, { k: 'b2', t: '3', s: 'active' }, { k: 'b3', t: '4', s: 'active' }];
      return [
        F(a, 'Two arrays: [1, 2] (plain) and [3, 4] (highlighted).'),
        F(st(a, { 0: 'keep', 1: 'keep', 2: 'keep', 3: 'keep' }), 'concat copies both into one…'),
        F(st(a), '…a NEW array. a and b are unchanged.', [{ k: 'c0', t: '1', s: 'new' }, { k: 'c1', t: '2', s: 'new' }, { k: 'c2', t: '3', s: 'new' }, { k: 'c3', t: '4', s: 'new' }], 'new array'),
      ];
    },
  },
  {
    id: 'reverse', name: 'reverse()', sig: 'arr.reverse()', tag: 'reorders',
    mutates: true,
    what: 'Flips the order. First becomes last.',
    code: "const a = [1, 2, 3, 4];\na.reverse();\n// a → [4,3,2,1]",
    tip: 'Changes the original. Use [...a].reverse() to keep it.',
    frames: () => {
      const a = cells([1, 2, 3, 4]);
      const [c0, c1, c2, c3] = a;
      return [
        F(a, 'Start: 1, 2, 3, 4.'),
        F(st(a, { 0: 'active', 3: 'active' }), 'Swap the two ENDS…'),
        F(st([c3, c1, c2, c0], { 0: 'keep', 3: 'keep' }), '…then work inward.'),
        F(st([c3, c2, c1, c0], { 1: 'keep', 2: 'keep' }), 'Swap the middle pair. Done: 4, 3, 2, 1.'),
      ];
    },
  },
  {
    id: 'sort', name: 'sort()', sig: 'arr.sort((a, b) => a - b)', tag: 'reorders',
    mutates: true,
    what: 'Puts items in order. Give it a compare function for numbers.',
    code: "const a = [3, 1, 4, 2];\na.sort((x, y) => x - y);\n// a → [1,2,3,4]",
    tip: 'Without a compare function, sort() orders as TEXT: [10, 9, 1].sort() → [1, 10, 9].',
    frames: () => {
      let a = cells([3, 1, 4, 2]);
      const out = [F(a, 'Unsorted. We compare neighbours and swap if out of order.')];
      const arr = [...a];
      for (let pass = 0; pass < arr.length - 1; pass++) {
        for (let i = 0; i < arr.length - 1 - pass; i++) {
          const bad = Number(arr[i].t) > Number(arr[i + 1].t);
          out.push(F(st(arr, { [i]: 'active', [i + 1]: 'active' }), `Compare ${arr[i].t} and ${arr[i + 1].t}: ${bad ? 'wrong order → swap' : 'fine → keep'}.`));
          if (bad) {
            [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
            out.push(F(st(arr, { [i]: 'keep', [i + 1]: 'keep' }), 'Swapped!'));
          }
        }
      }
      out.push(F(st(arr, { 0: 'keep', 1: 'keep', 2: 'keep', 3: 'keep' }), 'Sorted: 1, 2, 3, 4.'));
      return out;
    },
  },
  {
    id: 'join', name: 'join()', sig: 'arr.join(separator)', tag: 'to text',
    mutates: false,
    what: 'Glues all items into ONE string, with a separator between them.',
    code: "const a = ['🍎', '🍌', '🍇'];\nconst s = a.join(' - ');\n// s → '🍎 - 🍌 - 🍇'",
    tip: 'The reverse of string.split().',
    frames: () => {
      const a = cells(fruit);
      const b = [];
      const out = [F(a, "join(' - ') turns the array into text.")];
      fruit.forEach((f, i) => {
        if (i) b.push({ k: 'sep' + i, t: '-', s: 'new' });
        b.push({ k: 'f' + i, t: f, s: 'new' });
        out.push(F(st(a, { [i]: 'active' }), `Add ${f}${i ? ' after the separator' : ''}.`, [...b], 'string'));
      });
      out.push(F(a, "Result: '🍎 - 🍌 - 🍇'.", b.map((c) => ({ ...c, s: 'keep' })), 'string'));
      return out;
    },
  },
  {
    id: 'forEach', name: 'forEach()', sig: 'arr.forEach(fn)', tag: 'loops',
    mutates: false,
    what: 'Runs a function once for each item. Returns nothing.',
    code: "[1, 2, 3].forEach((n) => {\n  console.log(n * 10);\n});\n// logs 10, 20, 30",
    tip: 'Good for side effects (logging, saving). Need a result? Use map.',
    frames: () => {
      const a = cells([1, 2, 3]);
      const b = [];
      const out = [F(a, 'forEach visits every item, in order.')];
      [1, 2, 3].forEach((n, i) => {
        b.push({ k: 'l' + i, t: String(n * 10), s: 'new' });
        out.push(F(st(a, { [i]: 'active' }), `Run the function for ${n} → log ${n * 10}.`, [...b], 'console.log'));
      });
      out.push(F(a, 'Finished. forEach itself returns undefined.', b.map((c) => ({ ...c, s: '' })), 'console.log'));
      return out;
    },
  },
  {
    id: 'map', name: 'map()', sig: 'arr.map(fn)', tag: 'transforms',
    mutates: false,
    what: 'Transforms EVERY item and returns a NEW array of the same length.',
    code: "const a = [1, 2, 3];\nconst b = a.map((n) => n * 2);\n// b → [2,4,6]",
    tip: 'Same length in, same length out.',
    frames: () => {
      const src = [1, 2, 3];
      const a = cells(src);
      const b = [];
      const out = [F(a, 'map((n) => n * 2): double every item.')];
      src.forEach((n, i) => {
        b.push({ k: 'm' + i, t: String(n * 2), s: 'new' });
        out.push(F(st(a, { [i]: 'active' }), `${n} → ${n * 2}`, [...b], 'new array'));
      });
      out.push(F(a, 'A new array, the original is unchanged.', b.map((c) => ({ ...c, s: 'keep' })), 'new array'));
      return out;
    },
  },
  {
    id: 'filter', name: 'filter()', sig: 'arr.filter(fn)', tag: 'selects',
    mutates: false,
    what: 'Keeps only the items for which your function returns true.',
    code: "const a = [1, 5, 2, 8, 3];\nconst big = a.filter((n) => n > 2);\n// big → [5,8,3]",
    tip: 'Result can be shorter. If nothing passes you get [].',
    frames: () => {
      const src = [1, 5, 2, 8, 3];
      const a = cells(src);
      const b = [];
      const out = [F(a, 'filter((n) => n > 2): keep numbers bigger than 2.')];
      const marks = {};
      src.forEach((n, i) => {
        const ok = n > 2;
        out.push(F(st(a, { ...marks, [i]: 'active' }), `Is ${n} > 2 ?`, [...b], 'new array'));
        marks[i] = ok ? 'keep' : 'drop';
        if (ok) b.push({ k: 'f' + i, t: String(n), s: 'new' });
        out.push(F(st(a, marks), ok ? `Yes → keep ${n}.` : `No → skip ${n}.`, [...b], 'new array'));
      });
      out.push(F(st(a, marks), 'Only the passing items remain.', b.map((c) => ({ ...c, s: 'keep' })), 'new array'));
      return out;
    },
  },
  {
    id: 'find', name: 'find()', sig: 'arr.find(fn)', tag: 'searches',
    mutates: false,
    what: 'Returns the FIRST item that passes the test, then stops looking.',
    code: "const a = [1, 5, 2, 8];\nconst x = a.find((n) => n > 4);\n// x → 5   (8 is never checked)",
    tip: 'No match → undefined. Use findIndex for its position.',
    frames: () => {
      const src = [1, 5, 2, 8];
      const a = cells(src);
      const out = [F(a, 'find((n) => n > 4): first number bigger than 4.')];
      out.push(F(st(a, { 0: 'active' }), 'Is 1 > 4 ? No.'));
      out.push(F(st(a, { 0: 'drop', 1: 'active' }), 'Is 5 > 4 ? Yes!'));
      out.push(F(st(a, { 0: 'drop', 1: 'keep', 2: 'dim', 3: 'dim' }), 'Found it, so stop. 2 and 8 are never checked.', [{ k: 'r', t: '5', s: 'keep' }], 'returns'));
      return out;
    },
  },
  {
    id: 'reduce', name: 'reduce()', sig: 'arr.reduce((acc, item) => …, start)', tag: 'combines',
    mutates: false,
    what: 'Boils the whole array down to ONE value (a sum, an object, anything).',
    code: "const a = [1, 2, 3, 4];\nconst sum = a.reduce((acc, n) => acc + n, 0);\n// sum → 10",
    tip: 'acc is the running total carried from step to step.',
    frames: () => {
      const src = [1, 2, 3, 4];
      const a = cells(src);
      let acc = 0;
      const out = [F(a, 'reduce((acc, n) => acc + n, 0): start with acc = 0.', [{ k: 'acc0', t: '0', s: '' }], 'acc')];
      src.forEach((n, i) => {
        const nxt = acc + n;
        out.push(F(st(a, { [i]: 'active' }), `acc ${acc} + ${n} = ${nxt}`, [{ k: 'acc' + nxt, t: String(nxt), s: 'new' }], 'acc'));
        acc = nxt;
      });
      out.push(F(st(a, { 0: 'keep', 1: 'keep', 2: 'keep', 3: 'keep' }), 'Everything is folded into one value: 10.', [{ k: 'acc' + acc, t: String(acc), s: 'keep' }], 'returns'));
      return out;
    },
  },
  {
    id: 'some', name: 'some()', sig: 'arr.some(fn)', tag: 'tests',
    mutates: false,
    what: 'true if AT LEAST ONE item passes the test.',
    code: "[1, 3, 8, 5].some((n) => n % 2 === 0);\n// → true  (8 is even)",
    tip: 'Stops at the first pass. Empty array → false.',
    frames: () => {
      const a = cells([1, 3, 8, 5]);
      return [
        F(a, 'some((n) => n is even): is ANY number even?'),
        F(st(a, { 0: 'active' }), '1 is odd.'),
        F(st(a, { 0: 'drop', 1: 'active' }), '3 is odd.'),
        F(st(a, { 0: 'drop', 1: 'drop', 2: 'keep', 3: 'dim' }), '8 is even → stop right here.', [{ k: 'r', t: 'true', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'every', name: 'every()', sig: 'arr.every(fn)', tag: 'tests',
    mutates: false,
    what: 'true only if ALL items pass the test.',
    code: "[2, 4, 7, 8].every((n) => n % 2 === 0);\n// → false  (7 fails)",
    tip: 'Stops at the first failure. Empty array → true.',
    frames: () => {
      const a = cells([2, 4, 7, 8]);
      return [
        F(a, 'every((n) => n is even): are ALL numbers even?'),
        F(st(a, { 0: 'keep' }), '2 ✓'),
        F(st(a, { 0: 'keep', 1: 'keep' }), '4 ✓'),
        F(st(a, { 0: 'keep', 1: 'keep', 2: 'drop', 3: 'dim' }), '7 ✗ → one failure is enough. Stop.', [{ k: 'r', t: 'false', s: 'drop' }], 'returns'),
      ];
    },
  },
  {
    id: 'includes', name: 'includes()', sig: 'arr.includes(value)', tag: 'searches',
    mutates: false,
    what: 'true / false: is this value somewhere in the array?',
    code: "['🍎','🍌','🍇'].includes('🍌');\n// → true\n['🍎','🍌','🍇'].indexOf('🍇');\n// → 2  (position, or -1)",
    tip: 'indexOf gives the POSITION (-1 if missing).',
    frames: () => {
      const a = cells(fruit);
      return [
        F(a, "includes('🍇'): look for 🍇."),
        F(st(a, { 0: 'active' }), '🍎 ≠ 🍇'),
        F(st(a, { 0: 'drop', 1: 'active' }), '🍌 ≠ 🍇'),
        F(st(a, { 0: 'drop', 1: 'drop', 2: 'keep' }), 'Found 🍇 → true. (indexOf would return 2.)', [{ k: 'r', t: 'true', s: 'keep' }], 'returns'),
      ];
    },
  },
];

/* ============================== STRING ============================== */

const chars = (s, p = 'a') => cells([...s], p);

export const STRING_METHODS = [
  {
    id: 'toUpperCase', name: 'toUpperCase()', sig: 'str.toUpperCase()', tag: 'case',
    mutates: false,
    what: 'Returns a copy with every letter in CAPITALS.',
    code: "'hello'.toUpperCase();\n// → 'HELLO'\n'HELLO'.toLowerCase();\n// → 'hello'",
    tip: 'Strings never change in place, you always get a new string.',
    frames: () => {
      const s = 'hello';
      const a = chars(s);
      const b = [];
      const out = [F(a, "'hello'.toUpperCase()")];
      [...s].forEach((c, i) => {
        b.push({ k: 'u' + i, t: c.toUpperCase(), s: 'new' });
        out.push(F(st(a, { [i]: 'active' }), `${c} → ${c.toUpperCase()}`, [...b], 'new string'));
      });
      out.push(F(a, "Result 'HELLO'. The original is still 'hello'.", b.map((c) => ({ ...c, s: 'keep' })), 'new string'));
      return out;
    },
  },
  {
    id: 'trim', name: 'trim()', sig: 'str.trim()', tag: 'clean',
    mutates: false,
    what: 'Removes spaces from the START and END (not the middle).',
    code: "'  hi there  '.trim();\n// → 'hi there'",
    tip: 'Great for cleaning form input. See also trimStart / trimEnd.',
    frames: () => {
      const s = '  hi  ';
      const a = chars(s);
      return [
        F(a, "'  hi  ' has spaces (␣) on both sides."),
        F(st(a, { 0: 'drop', 1: 'drop', 4: 'drop', 5: 'drop' }), 'trim() marks the outer whitespace.'),
        F(st(a, { 0: 'drop', 1: 'drop', 4: 'drop', 5: 'drop' }), "They are thrown away. Result: 'hi'.", [{ k: 'b2', t: 'h', s: 'keep' }, { k: 'b3', t: 'i', s: 'keep' }], 'new string'),
      ];
    },
  },
  {
    id: 'slice', name: 'slice()', sig: 'str.slice(start, end)', tag: 'extract',
    mutates: false,
    what: 'Copies a piece of the text. `end` is not included. Negative counts from the end.',
    code: "'rocket'.slice(1, 4);\n// → 'ock'\n'rocket'.slice(-3);\n// → 'ket'",
    tip: 'Index starts at 0. Same idea as array slice.',
    frames: () => {
      const a = chars('rocket');
      return [
        F(a, "slice(1, 4) on 'rocket': from index 1 up to (not including) 4."),
        F(st(a, { 1: 'keep', 2: 'keep', 3: 'keep' }), 'Indexes 1, 2, 3 are chosen.'),
        F(st(a, { 1: 'keep', 2: 'keep', 3: 'keep' }), "Copied out: 'ock'.", [{ k: 'b1', t: 'o', s: 'new' }, { k: 'b2', t: 'c', s: 'new' }, { k: 'b3', t: 'k', s: 'new' }], 'new string'),
      ];
    },
  },
  {
    id: 'at', name: 'charAt() / at()', sig: 'str.at(index)', tag: 'extract',
    mutates: false,
    what: 'Gets ONE character by its position. at(-1) is the last one.',
    code: "'hello'.charAt(1);\n// → 'e'\n'hello'.at(-1);\n// → 'o'",
    tip: 'Negative index only works with at().',
    frames: () => {
      const a = chars('hello');
      return [
        F(a, "Each letter has a position, starting at 0."),
        F(st(a, { 1: 'keep' }), 'charAt(1) → the letter at position 1.', [{ k: 'r', t: 'e', s: 'keep' }], 'returns'),
        F(st(a, { 4: 'keep' }), 'at(-1) → counts from the END: the last letter.', [{ k: 'r2', t: 'o', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'indexOf', name: 'indexOf()', sig: 'str.indexOf(text)', tag: 'search',
    mutates: false,
    what: 'Position of the first match, or -1 if it is not there.',
    code: "'hello'.indexOf('l');\n// → 2\n'hello'.indexOf('z');\n// → -1",
    tip: 'Only finds the FIRST match. Use lastIndexOf for the last.',
    frames: () => {
      const a = chars('hello');
      return [
        F(a, "indexOf('l'): scan from the left."),
        F(st(a, { 0: 'active' }), 'h is not l'),
        F(st(a, { 0: 'drop', 1: 'active' }), 'e is not l'),
        F(st(a, { 0: 'drop', 1: 'drop', 2: 'keep' }), 'Found l at position 2 → stop.', [{ k: 'r', t: '2', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'includes', name: 'includes()', sig: 'str.includes(text)', tag: 'search',
    mutates: false,
    what: 'true / false: does the text contain this piece?',
    code: "'javascript'.includes('script');\n// → true",
    tip: 'Case-sensitive: "Hello".includes("h") is false.',
    frames: () => {
      const a = chars('javascript');
      return [
        F(a, "includes('script'): slide a window along the text."),
        F(st(a, { 0: 'active', 1: 'active', 2: 'active', 3: 'active', 4: 'active', 5: 'active' }), 'java.. ≠ script'),
        F(st(a, { 2: 'active', 3: 'active', 4: 'active', 5: 'active', 6: 'active', 7: 'active' }), 'vascri ≠ script'),
        F(st(a, { 4: 'keep', 5: 'keep', 6: 'keep', 7: 'keep', 8: 'keep', 9: 'keep' }), 'script = script ✓', [{ k: 'r', t: 'true', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'startsWith', name: 'startsWith() / endsWith()', sig: 'str.startsWith(text)', tag: 'search',
    mutates: false,
    what: 'Checks how the text begins (or ends).',
    code: "'hello.js'.startsWith('he');\n// → true\n'hello.js'.endsWith('.js');\n// → true",
    tip: 'Handy for file extensions and URLs.',
    frames: () => {
      const a = chars('hello.js');
      return [
        F(a, "'hello.js': check the start and the end."),
        F(st(a, { 0: 'keep', 1: 'keep' }), "startsWith('he') → the first two letters match.", [{ k: 'r', t: 'true', s: 'keep' }], 'returns'),
        F(st(a, { 5: 'keep', 6: 'keep', 7: 'keep' }), "endsWith('.js') → the last three match.", [{ k: 'r2', t: 'true', s: 'keep' }], 'returns'),
      ];
    },
  },
  {
    id: 'replace', name: 'replace()', sig: 'str.replace(find, with)', tag: 'edit',
    mutates: false,
    what: 'Swaps the FIRST match for new text.',
    code: "'banana'.replace('a', 'o');\n// → 'bonana'",
    tip: 'Only the first match changes. For all of them use replaceAll.',
    frames: () => {
      const a = chars('banana');
      const out = [...'banana'].map((c, i) => ({ k: 'b' + i, t: c === 'a' && i === 1 ? 'o' : c, s: i === 1 ? 'new' : '' }));
      return [
        F(a, "replace('a', 'o'): look for the first 'a'."),
        F(st(a, { 1: 'active' }), "Found one at position 1."),
        F(st(a), "Swapped for 'o'. The later a's are left alone.", out, 'new string'),
      ];
    },
  },
  {
    id: 'replaceAll', name: 'replaceAll()', sig: 'str.replaceAll(find, with)', tag: 'edit',
    mutates: false,
    what: 'Swaps EVERY match for new text.',
    code: "'banana'.replaceAll('a', 'o');\n// → 'bonono'",
    tip: 'Like replace, but does not stop at the first one.',
    frames: () => {
      const a = chars('banana');
      const all = [1, 3, 5];
      const out = [...'banana'].map((c, i) => ({ k: 'b' + i, t: all.includes(i) ? 'o' : c, s: all.includes(i) ? 'new' : '' }));
      return [
        F(a, "replaceAll('a', 'o'): every 'a' becomes 'o'."),
        F(st(a, { 1: 'active', 3: 'active', 5: 'active' }), 'All three a’s are found.'),
        F(st(a), "Result: 'bonono'.", out, 'new string'),
      ];
    },
  },
  {
    id: 'split', name: 'split()', sig: 'str.split(separator)', tag: 'to array',
    mutates: false,
    what: 'Cuts the text at every separator and returns an ARRAY of pieces.',
    code: "'I love JS'.split(' ');\n// → ['I', 'love', 'JS']\n'abc'.split('');\n// → ['a','b','c']",
    tip: 'The reverse of array.join().',
    frames: () => {
      const a = chars('I love JS');
      return [
        F(a, "split(' '): cut wherever there is a space."),
        F(st(a, { 1: 'drop', 6: 'drop' }), 'Two spaces = two cuts.'),
        F(st(a, { 1: 'drop', 6: 'drop' }), 'Three pieces → an array of strings.', [{ k: 'w0', t: 'I', s: 'new' }, { k: 'w1', t: 'love', s: 'new' }, { k: 'w2', t: 'JS', s: 'new' }], 'array'),
      ];
    },
  },
  {
    id: 'repeat', name: 'repeat()', sig: 'str.repeat(times)', tag: 'build',
    mutates: false,
    what: 'Returns the text repeated several times.',
    code: "'ha'.repeat(3);\n// → 'hahaha'",
    tip: 'Handy for dividers: "-".repeat(20).',
    frames: () => {
      const a = chars('ha');
      const b = [];
      const out = [F(a, "repeat(3): write 'ha' three times.")];
      for (let r = 0; r < 3; r++) {
        b.push({ k: 'r' + r + 'h', t: 'h', s: 'new' }, { k: 'r' + r + 'a', t: 'a', s: 'new' });
        out.push(F(st(a, { 0: 'active', 1: 'active' }), `Copy #${r + 1}`, [...b], 'new string'));
      }
      out.push(F(a, "Result: 'hahaha'.", b.map((c) => ({ ...c, s: 'keep' })), 'new string'));
      return out;
    },
  },
  {
    id: 'padStart', name: 'padStart()', sig: 'str.padStart(length, fill)', tag: 'build',
    mutates: false,
    what: 'Adds filler to the FRONT until the text reaches a length.',
    code: "'42'.padStart(5, '0');\n// → '00042'\n'7'.padEnd(3, '*');\n// → '7**'",
    tip: 'Perfect for 05:07 clocks and invoice numbers.',
    frames: () => {
      const a = chars('42');
      return [
        F(a, "padStart(5, '0'): make it 5 long, filling the front with 0."),
        F(a, 'Length is 2. We need 3 more characters.', [{ k: 'p0', t: '0', s: 'new' }, { k: 'p1', t: '0', s: 'new' }, { k: 'p2', t: '0', s: 'new' }], 'filler'),
        F(a, "Filler goes in front: '00042'.", [{ k: 'p0', t: '0', s: 'new' }, { k: 'p1', t: '0', s: 'new' }, { k: 'p2', t: '0', s: 'new' }, { k: 'a0', t: '4', s: 'keep' }, { k: 'a1', t: '2', s: 'keep' }], 'new string'),
      ];
    },
  },
  {
    id: 'reverseStr', name: 'reverse a string', sig: "str.split('').reverse().join('')", tag: 'combo',
    mutates: false,
    what: 'Strings have no reverse(). Chain split → reverse → join instead.',
    code: "'abc'.split('')   // ['a','b','c']\n     .reverse()   // ['c','b','a']\n     .join('');   // 'cba'",
    tip: 'Methods chain: the output of one is the input of the next.',
    frames: () => {
      const a = chars('abc');
      const [c0, c1, c2] = a;
      return [
        F(a, "Goal: turn 'abc' into 'cba'."),
        F(st(a, { 0: 'active', 1: 'active', 2: 'active' }), "1) split('') → an array of letters."),
        F(st([c2, c1, c0], { 0: 'active', 1: 'active', 2: 'active' }), '2) reverse() flips that array.'),
        F(st([c2, c1, c0], { 0: 'keep', 1: 'keep', 2: 'keep' }), "3) join('') glues it back into a string.", [{ k: 'a2', t: 'c', s: 'keep' }, { k: 'a1', t: 'b', s: 'keep' }, { k: 'a0', t: 'a', s: 'keep' }], 'string'),
      ];
    },
  },
];
