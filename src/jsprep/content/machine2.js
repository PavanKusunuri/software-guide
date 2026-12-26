/* Section 5, continued: classic array, matrix and graph exercises. Outputs are verified by scripts/verify-jsprep.mjs. */
export const MACHINE2 = [
  {
    id: 'machine-sort', cat: 'machine', icon: '🔀', title: 'Merge two sorted arrays & a sort polyfill',
    tagline: 'One small function, merge, solves both questions.',
    ask: "Task: \"Merge two sorted arrays without calling `sort`.\" Follow-up: \"Now write `Array.prototype.sort` yourself.\" Tests two-pointer thinking, and whether you know the odd defaults of the built-in `sort`.",
    idea: [
      "**Merge:** put one pointer at the start of each array. Compare the two values, take the smaller one, move that pointer. When one array is finished, append the rest of the other. Every element is touched once: **O(n + m)**. Joining and sorting again would cost O((n + m) log(n + m)) and ignore that the inputs are already sorted.",
      "**Sort** then follows with *merge sort*: split the array in half, sort each half by calling yourself, merge the two halves. That is **O(n log n)** time and O(n) extra memory. Taking the left value when both are equal (`<=`) makes the sort **stable**: equal elements keep their order, which the language has required since ES2019.",
      "**The odd defaults:** without a comparator, the built-in `sort` compares values as **strings**, so `[10, 9, 1].sort()` gives `[1, 10, 9]`. It changes the original array, and it puts `undefined` at the end without asking the comparator. `toSorted()` (ES2023) returns a new array instead.",
    ],
    codes: [{
      title: 'Solution + tests', src: `function mergeSorted(a, b, cmp = (x, y) => x - y) {
  const out = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    out.push(cmp(a[i], b[j]) <= 0 ? a[i++] : b[j++]);   // <= keeps it stable
  }
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}

const byString = (x, y) => (String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0);

Array.prototype.mySort = function (cmp = byString) {
  const split = (arr) => {
    if (arr.length < 2) return arr;
    const mid = arr.length >> 1;
    return mergeSorted(split(arr.slice(0, mid)), split(arr.slice(mid)), cmp);
  };
  const values = this.filter((x) => x !== undefined);
  const sorted = split(values);
  for (let i = 0; i < this.length; i++) this[i] = sorted[i];   // the rest becomes undefined
  return this;                                                 // same array, like the built-in
};

console.log(mergeSorted([1, 4, 9], [2, 3, 10, 11]), mergeSorted([], [5]));
console.log([10, 9, 1].mySort(), [10, 9, 1].mySort((a, b) => a - b));
console.log([3, undefined, 1].mySort());
const people = [{ n: 'Ada', a: 30 }, { n: 'Bo', a: 25 }, { n: 'Cy', a: 30 }];
console.log(people.mySort((x, y) => x.a - y.a).map((p) => p.n).join(' '));`,
      out: `[ 1, 2, 3, 4, 9, 10, 11 ] [ 5 ]
[ 1, 10, 9 ] [ 1, 9, 10 ]
[ 1, 3, undefined ]
Bo Ada Cy` },
    {
      title: 'Follow-up: merge into the first array, without extra memory', src: `// a has free places at the end. Fill from the back, so nothing is overwritten too early.
function mergeInto(a, m, b, n) {
  let i = m - 1, j = n - 1;
  for (let k = m + n - 1; j >= 0; k--) {
    a[k] = i >= 0 && a[i] > b[j] ? a[i--] : b[j--];
  }
  return a;
}
console.log(mergeInto([1, 5, 8, 0, 0, 0], 3, [2, 6, 9], 3));
console.log(mergeInto([0], 0, [4], 1));`,
      out: `[ 1, 2, 5, 6, 8, 9 ]
[ 4 ]` }],
    traps: ["`[10, 9, 1].sort()` without a comparator sorts as text.", "`sort((a, b) => a > b)` returns a boolean instead of a negative or positive number, so the result is wrong.", "Using `shift()` in the merge loop: each call moves the whole array, and the solution becomes O(n²).", "Forgetting the leftovers when one array is longer."],
    qa: [
      { q: 'How do you merge two sorted arrays?', a: "Two pointers. Compare the two current values, push the smaller one and advance its pointer. At the end, append the rest. O(n + m) time." },
      { q: 'What does [1, 10, 2].sort() return, and why?', a: "`[1, 10, 2]`. Without a comparator the values are compared as strings, and \"10\" comes before \"2\". Pass `(a, b) => a - b` for numbers." },
      { q: 'What does "stable sort" mean?', a: "Elements that compare as equal keep their original order. So you can sort by name first and by age second, and people of the same age are still sorted by name. JavaScript guarantees it since ES2019." },
    ],
    related: ['array-methods', 'machine-array'],
  },
  {
    id: 'machine-matrix', cat: 'machine', icon: '🔲', title: '2D arrays: change, transpose, rotate, spiral',
    tagline: 'A 2D array is an array of rows. Keep that picture and the index puzzles become easy.',
    ask: "Task: \"Set a value in a 2D array without changing the original\", then \"rotate the matrix by 90 degrees\" or \"print it in a spiral\". Tests references, nested loops and calm work with indexes.",
    idea: [
      "`grid[r][c]` means: take row `r`, then column `c` in it. The outer array holds **references** to the rows. So `[...grid]` copies only the outer array, and changing `copy[0][0]` also changes the original. For an immutable update, copy the outer array **and** the row you change. This is exactly what you do with React state.",
      "Creating a grid has a famous trap: `Array(3).fill(Array(3).fill(0))` puts the **same row** in all three places. Use `Array.from({ length: 3 }, () => Array(3).fill(0))`, which runs the function once per row.",
      "**Transpose** swaps rows and columns: `out[c][r] = grid[r][c]`. **Rotating by 90° clockwise** is a transpose followed by reversing each row. **Spiral:** take the top row, rotate the rest counter-clockwise, repeat.",
    ],
    codes: [{
      title: 'Solutions + tests', src: `const makeGrid = (rows, cols, value = 0) => Array.from({ length: rows }, () => Array(cols).fill(value));

// New outer array + new row. The other rows are shared.
const setCell = (grid, r, c, value) =>
  grid.map((row, i) => (i === r ? row.map((x, j) => (j === c ? value : x)) : row));

const transpose = (grid) => (grid[0] ?? []).map((_, c) => grid.map((row) => row[c]));
const rotateRight = (grid) => transpose(grid).map((row) => row.reverse());

const spiral = (grid) => {
  const rest = grid.map((row) => [...row]);
  const out = [];
  let g = rest;
  while (g.length) {
    out.push(...g[0]);                                   // take the top row
    g = transpose(g.slice(1)).reverse();                 // turn the rest to the left
  }
  return out;
};

const wrong = Array(2).fill(Array(2).fill(0));
wrong[0][0] = 9;
console.log(wrong, makeGrid(2, 2));

const g = [[1, 2, 3], [4, 5, 6]];
const next = setCell(g, 0, 1, 99);
console.log(g[0], next[0], next[1] === g[1]);
console.log(transpose(g));
console.log(rotateRight(g));
console.log(spiral([[1, 2, 3], [4, 5, 6], [7, 8, 9]]).join(' '));
console.log(g.flat().reduce((a, b) => a + b, 0));`,
      out: `[ [ 9, 0 ], [ 9, 0 ] ] [ [ 0, 0 ], [ 0, 0 ] ]
[ 1, 2, 3 ] [ 1, 99, 3 ] true
[ [ 1, 4 ], [ 2, 5 ], [ 3, 6 ] ]
[ [ 4, 1 ], [ 5, 2 ], [ 6, 3 ] ]
1 2 3 6 9 8 7 4 5
21` }],
    traps: ["`Array(3).fill([])` stores one shared row three times.", "`[...grid]` is a shallow copy: the rows are still the same objects.", "Swapping the order: it is `grid[row][col]`, so y comes before x.", "Assuming that the grid is square. Test with 2 × 3."],
    qa: [
      { q: 'How do you update one cell of a 2D array immutably?', a: "`grid.map((row, i) => i === r ? row.map((x, j) => j === c ? value : x) : row)`. Only the outer array and the changed row are new. The other rows keep their reference, so memoised row components do not render again." },
      { q: 'How do you rotate a matrix by 90 degrees?', a: "Transpose it, then reverse each row for clockwise. For counter-clockwise, transpose it and reverse the order of the rows. O(rows × columns)." },
    ],
    related: ['references', 'array-methods'],
  },
  {
    id: 'machine-strings', cat: 'machine', icon: '🔠', title: 'String & array problems: count, group, pair, rotate',
    tagline: 'Most of them fall to one tool: a Map that remembers what you have already seen.',
    ask: "Tasks such as \"first character that appears once\", \"group the anagrams\", \"can this note be built from these letters?\", \"two numbers that add up to a target\" and \"rotate an array by k\". They test whether you reach for a `Map` instead of a loop inside a loop.",
    idea: [
      "**Count first, then answer.** For uniqueness and \"can I build this word\", one pass fills a `Map` of counts and a second pass reads it. That is **O(n)** instead of O(n²).",
      "**Find a key that makes equal things identical.** All anagrams have the same sorted letters, so that string is the group key. For two-sum, the key you look up is `target - n`, the partner you still need.",
      "**Say the edge cases:** empty input, no answer, repeated values, extra spaces, and `k` that is negative or larger than the array. `for...of` and `[...s]` walk by code point, so an emoji is not cut in half.",
    ],
    codes: [{
      title: 'Solutions + tests', src: `const counts = (items) => {
  const m = new Map();
  for (const x of items) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
};

const firstUnique = (s) => {
  const c = counts(s);
  return [...s].find((ch) => c.get(ch) === 1) ?? null;
};

const groupAnagrams = (words) => {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
};

const reverseWords = (s) => s.trim().split(/\\s+/).reverse().join(' ');

// can the note be cut out of these letters, using each letter once?
const canBuild = (note, letters) => {
  const left = counts(letters);
  for (const ch of note) {
    if (!left.get(ch)) return false;
    left.set(ch, left.get(ch) - 1);
  }
  return true;
};

// the first word in the list that the note's letters can spell
const findWordInNote = (note, words) => words.find((w) => canBuild(w, note)) ?? null;

const twoSum = (nums, target) => {
  const seen = new Map();                       // value -> index
  for (let i = 0; i < nums.length; i++) {
    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];
    seen.set(nums[i], i);
  }
  return null;
};

const rotate = (a, k) => {
  if (!a.length) return [];
  const n = ((k % a.length) + a.length) % a.length;   // negative and large k
  return [...a.slice(-n), ...a.slice(0, -n)];
};

console.log(firstUnique('swiss'), firstUnique('aabb'));
console.log(groupAnagrams(['eat', 'tea', 'tan', 'ate', 'nat', 'bat']));
console.log(reverseWords('  the sky   is blue '));
console.log(canBuild('aab', 'baa'), canBuild('aa', 'ab'));
console.log(findWordInNote('ctay', ['dog', 'baby', 'cat']), findWordInNote('tabx', ['cat']));
console.log(twoSum([2, 7, 11, 15], 9), twoSum([3, 3], 6), twoSum([1], 2));
console.log(rotate([1, 2, 3, 4, 5], 2), rotate([1, 2, 3], -1), rotate([1, 2, 3], 3));`,
      out: `w null
[ [ 'eat', 'tea', 'ate' ], [ 'tan', 'nat' ], [ 'bat' ] ]
blue is sky the
true false
cat null
[ 0, 1 ] [ 0, 1 ] null
[ 4, 5, 1, 2, 3 ] [ 2, 3, 1 ] [ 1, 2, 3 ]` }],
    traps: ["`indexOf` or `includes` inside a loop is a hidden second loop.", "Storing the value before checking for its partner pairs a number with itself.", "A plain object as a counter has inherited keys such as `constructor`; use a `Map`."],
    qa: [
      { q: 'What is the complexity of group anagrams?', a: "For n words of length k, sorting each word makes it **O(n · k log k)**. A key built from 26 letter counts makes it O(n · k)." },
      { q: 'How would two-sum change if the array were sorted?', a: "Use two pointers, one at each end: move the left one up when the sum is too small and the right one down when it is too big. O(n) time and no extra memory." },
      { q: 'Why is a Map better than an object for counting?', a: "Any value can be a key, it has a `size`, it keeps insertion order for all keys and it has no inherited properties that collide with your data." },
    ],
    related: ['array-methods', 'machine-utils', 'collections'],
  },
  {
    id: 'machine-bits', cat: 'machine', icon: '🔟', title: 'Bitwise & binary problems',
    tagline: 'Six operators, three tricks and one trap: JavaScript does bit work in 32 bits.',
    ask: "Tasks such as \"is this a power of two?\", \"count the 1 bits\", \"find the number that appears once\", \"store permissions as flags\" and \"add two binary strings\".",
    idea: [
      "`&` keeps bits set in both, `|` in either, `^` in exactly one, `~` flips them all. `<<` shifts left, `>>` shifts right keeping the sign, and `>>>` shifts right filling with zeros.",
      "Three tricks solve most questions. `n & 1` tests odd. `n & (n - 1)` **clears the lowest set bit**, so it is zero only for a power of two. `x ^ x` is `0` and `x ^ 0` is `x`, so pairs cancel out.",
      "Bit operators convert their operands to **32-bit integers**. Large numbers are silently cut, so use `BigInt` beyond that. `n.toString(2)` and `parseInt(s, 2)` convert between number and binary text.",
    ],
    codes: [
      { title: 'Operators and the common questions', src: `const toBinary = (n) => (n >>> 0).toString(2);
console.log(toBinary(10), parseInt('1010', 2), toBinary(-1).length);
console.log(5 & 3, 5 | 3, 5 ^ 3, ~5, 1 << 4, -16 >> 2, -16 >>> 28);

const isOdd = (n) => (n & 1) === 1;
const isPowerOfTwo = (n) => n > 0 && (n & (n - 1)) === 0;
const countBits = (n) => {
  let count = 0;
  for (let x = n >>> 0; x; count++) x = (x & (x - 1)) >>> 0;   // drop one bit per turn
  return count;
};
console.log(isOdd(7), isOdd(-3), isPowerOfTwo(64), isPowerOfTwo(0), countBits(255), countBits(-1));

// every value appears twice except one: pairs cancel out
const single = (a) => a.reduce((x, n) => x ^ n, 0);
// one number from 0..length is missing
const missing = (a) => a.reduce((x, n, i) => x ^ n ^ (i + 1), 0);
console.log(single([4, 1, 2, 1, 2]), missing([3, 0, 1]));`,
      out: `1010 10 32
1 7 6 -6 16 -4 15
true true true false 8 32
4 2` },
      { title: 'Flags, adding binary strings and the 32-bit trap', src: `const READ = 1, WRITE = 2, DELETE = 4;
let role = READ | WRITE;
console.log(Boolean(role & WRITE), Boolean(role & DELETE));
role |= DELETE;          // grant
role &= ~WRITE;          // revoke
console.log(role, role.toString(2));

// works for strings far longer than a number can hold
function addBinary(a, b) {
  let i = a.length - 1, j = b.length - 1, carry = 0, out = '';
  while (i >= 0 || j >= 0 || carry) {
    const sum = carry + (i >= 0 ? Number(a[i--]) : 0) + (j >= 0 ? Number(b[j--]) : 0);
    out = (sum % 2) + out;
    carry = sum > 1 ? 1 : 0;
  }
  return out || '0';
}
console.log(addBinary('1011', '111'), addBinary('0', '0'));

console.log((2 ** 32) | 0, (2 ** 31) | 0, 1n << 40n);`,
      out: `true false
5 101
10010 0
0 -2147483648 1099511627776n` }],
    traps: ["`n & 1 === 1` is read as `n & (1 === 1)`: put brackets around the bit operation.", "`x | 0` is not a safe way to round: it breaks above about 2.1 billion.", "`~n` is `-n - 1`, not the positive opposite."],
    qa: [
      { q: 'How do you check whether a number is a power of two?', a: "`n > 0 && (n & (n - 1)) === 0`. A power of two has exactly one bit set, and subtracting one clears it and sets all the bits below." },
      { q: 'What is the difference between >> and >>>?', a: "`>>` copies the sign bit, so a negative number stays negative. `>>>` fills with zeros, so the result is always zero or positive." },
      { q: 'Where are bit flags used in real code?', a: "File permissions, feature flags packed into one integer and protocol headers. React also uses them internally to mark the kind of work a node needs. In ordinary app code a `Set` or separate booleans are often clearer." },
    ],
    related: ['types', 'coercion', 'machine-utils'],
  },
  {
    id: 'machine-bfs-dfs', cat: 'machine', icon: '🌲', title: 'BFS vs DFS',
    tagline: 'The same loop. A queue goes wide, a stack goes deep.',
    ask: "Task: \"Explain BFS and DFS\" or \"walk through this tree or graph\". In a frontend interview it often appears as the DOM, a menu tree, nested comments or a grid of cells.",
    idea: [
      "**BFS** (breadth-first search) visits all neighbours first, then their neighbours: level by level, like a wave. It uses a **queue** (first in, first out). Because it goes in rings, the first time it reaches a target is by a **shortest path**, if all steps cost the same.",
      "**DFS** (depth-first search) follows one path to its end, then goes back and tries the next one. It uses a **stack**: your own, or the call stack through recursion. Good for \"does a path exist?\", finding cycles, listing all combinations and working through nested data.",
      "Both take **O(V + E)** time: every node and every edge once. The difference is memory. BFS holds a whole level (large for wide graphs), DFS holds one path (large for deep ones). In a graph, unlike in a tree, you need a **visited** set, or you walk in circles forever.",
    ],
    codes: [{
      title: 'Traversal and shortest path', src: `const graph = { A: ['B', 'C'], B: ['D'], C: ['D', 'E'], D: ['F'], E: ['F'], F: [] };

function bfs(start) {
  const seen = new Set([start]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {      // moving index: faster than shift()
    for (const next of graph[queue[head]]) {
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return queue.join(' ');
}

function dfs(node, seen = new Set()) {
  if (seen.has(node)) return seen;
  seen.add(node);
  for (const next of graph[node]) dfs(next, seen);
  return seen;
}

function shortestPath(from, to) {
  const cameFrom = new Map([[from, null]]);
  const queue = [from];
  for (const node of queue) {                            // for...of also sees items added later
    if (node === to) {
      const path = [];
      for (let n = to; n !== null; n = cameFrom.get(n)) path.unshift(n);
      return path;
    }
    for (const next of graph[node]) if (!cameFrom.has(next)) { cameFrom.set(next, node); queue.push(next); }
  }
  return null;
}

console.log('BFS', bfs('A'));
console.log('DFS', [...dfs('A')].join(' '));
console.log(shortestPath('A', 'F').join(' > '), shortestPath('F', 'A'));`,
      out: `BFS A B C D E F
DFS A B D F C E
A > B > D > F null` },
    {
      title: 'In practice: nested comments and counting islands', src: `// DFS on a tree: find a comment, however deep it is
const comments = [{ id: 1, replies: [{ id: 2, replies: [{ id: 5, text: 'found me', replies: [] }] }] }, { id: 3, replies: [] }];
const find = (list, id) => {
  for (const c of list) {
    if (c.id === id) return c;
    const hit = find(c.replies, id);
    if (hit) return hit;
  }
  return null;
};
console.log(find(comments, 5).text, find(comments, 9));

// DFS on a grid with its own stack: how many separate islands of 1s?
function islands(grid) {
  const g = grid.map((row) => [...row]);
  let count = 0;
  g.forEach((row, r) => row.forEach((_, c) => {
    if (g[r][c] !== 1) return;
    count++;
    const stack = [[r, c]];
    while (stack.length) {
      const [y, x] = stack.pop();
      if (g[y]?.[x] !== 1) continue;                     // outside, water or already visited
      g[y][x] = 0;
      stack.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
    }
  }));
  return count;
}
console.log(islands([[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1], [1, 0, 0, 0]]));`,
      out: `found me null
3` }],
    traps: ["No `visited` set: a cycle becomes an endless loop.", "Marking nodes as visited when they leave the queue instead of when they enter: the same node is added many times.", "`queue.shift()` on a large array is O(n). Use a moving index.", "Recursive DFS on very deep data ends with \"Maximum call stack size exceeded\". Use your own stack."],
    qa: [
      { q: 'BFS vs DFS: what is the difference?', a: "BFS uses a queue and visits level by level, so it finds a shortest path in an unweighted graph. DFS uses a stack or recursion and follows one path to its end first. Both are O(V + E)." },
      { q: 'When do you choose BFS, and when DFS?', a: "BFS for the shortest path, the nearest match or anything 'level by level'. DFS for nested data, for finding cycles, for topological order and when you must try every path." },
      { q: 'Which one does the browser use for querySelector?', a: "It returns the first match in document order, which is a depth-first, pre-order walk through the DOM: an element first, then its children, then its next sibling." },
    ],
    related: ['machine-matrix', 'event-loop'],
  },
];
