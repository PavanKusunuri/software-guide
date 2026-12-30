/* Section 6: coding-round problems. Outputs are verified by scripts/verify-jsprep.mjs. */
const HEAP = String.raw`class Heap {                       // a small binary heap: JavaScript has none built in
  #a = [];
  constructor(before) { this.before = before; }
  get size() { return this.#a.length; }
  peek() { return this.#a[0]; }
  push(x) {
    const a = this.#a;
    let i = a.push(x) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.before(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop() {
    const a = this.#a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let best = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && this.before(a[c], a[best])) best = c;
        if (best === i) break;
        [a[i], a[best]] = [a[best], a[i]];
        i = best;
      }
    }
    return top;
  }
}`;

export const DSA = [
  {
    id: 'dsa-window', cat: 'dsa', icon: '🪟', title: 'Two pointers & sliding window: rain water, substrings',
    tagline: 'Move two indexes forward instead of trying every pair, and O(n²) becomes O(n).',
    ask: "Tasks: \"Trapping rain water\", \"longest substring without repeating characters\" and \"minimum window substring\". They test whether you can say what the window or the two pointers **guarantee** at each step.",
    idea: [
      "**Rain water:** the water above a bar is limited by the lower of the tallest bar to its left and to its right. Walk inwards from both ends and always move the **lower** side: its limit is already known.",
      "**Longest without repeats:** grow the window on the right. When the new character is already inside it, move the left edge just past its last position. A `Map` of last positions makes that one jump.",
      "**Minimum window:** count what you still need. Grow until nothing is missing, then shrink from the left while it stays complete, and remember the shortest.",
    ],
    codes: [{
      title: 'Solutions + tests', src: String.raw`function trap(h) {
  let l = 0, r = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
  while (l < r) {
    if (h[l] < h[r]) { leftMax = Math.max(leftMax, h[l]); water += leftMax - h[l++]; }
    else { rightMax = Math.max(rightMax, h[r]); water += rightMax - h[r--]; }
  }
  return water;
}

function longestUnique(s) {
  const last = new Map();
  let start = 0, best = '';
  for (let i = 0; i < s.length; i++) {
    const seen = last.get(s[i]);
    if (seen !== undefined && seen >= start) start = seen + 1;   // never move backwards
    last.set(s[i], i);
    if (i - start + 1 > best.length) best = s.slice(start, i + 1);
  }
  return best;
}

function minWindow(s, t) {
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = t.length, left = 0, best = '';
  for (let right = 0; right < s.length; right++) {
    const c = s[right];
    if (need.get(c) > 0) missing--;
    if (need.has(c)) need.set(c, need.get(c) - 1);       // negative means spare copies
    while (missing === 0 && left <= right) {
      if (!best || right - left + 1 < best.length) best = s.slice(left, right + 1);
      const out = s[left++];
      if (need.has(out)) {
        need.set(out, need.get(out) + 1);
        if (need.get(out) > 0) missing++;
      }
    }
  }
  return best;
}

console.log(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]), trap([4, 2, 0, 3, 2, 5]), trap([]));
console.log(longestUnique('abcabcbb'), longestUnique('pwwkew'), longestUnique('abba'));
console.log(minWindow('ADOBECODEBANC', 'ABC'), minWindow('aa', 'aa'), JSON.stringify(minWindow('a', 'aa')));`,
      out: String.raw`6 9 0
abc wke ab
BANC aa ""` }],
    traps: ["Moving the left edge back when the repeated character is outside the window (try `abba`).", "Counting letters as a set in minimum window, so `aa` is satisfied by one `a`.", "Recomputing the window with `slice` and `includes` on every step, which is O(n²) again."],
    qa: [
      { q: 'Why is it safe to move the lower side in rain water?', a: "The other side is at least as tall, so the water on the lower side is decided only by the highest bar already seen on that side." },
      { q: 'What is the complexity of the sliding window solutions?', a: "O(n): each index enters the window once and leaves at most once. The extra memory is the size of the character set." },
    ],
    related: ['machine-strings', 'array-methods'],
  },
  {
    id: 'dsa-heap', cat: 'dsa', icon: '⛰️', title: 'Heaps: kth largest, closest points, price stream',
    tagline: 'When you only need the best few, keep a heap instead of sorting everything again.',
    ask: "Tasks: \"Kth largest element\" (also in a stream), \"K closest points to the origin\" and \"`upsertCommodityPrice(timestamp, price)` with `getMaxCommodityPrice()`\". In JavaScript you have to write the heap yourself, so practise it.",
    idea: [
      "A **heap** is an array kept as a tree where every parent comes before its children. `push` and `pop` are O(log n); reading the top is O(1).",
      "**Kth largest:** keep a **min**-heap of size k. Its top is the kth largest, because everything smaller has been thrown out. That is O(n log k). For closest points keep a **max**-heap of size k and drop the farthest.",
      "**Price stream:** timestamps repeat with a new price, so a single \"max so far\" is wrong. Store `timestamp → price` in a `Map`, push every update onto a max-heap, and when reading, discard entries that no longer match the map (**lazy deletion**).",
    ],
    codes: [{
      title: 'Solutions + tests', src: HEAP + String.raw`

class KthLargest {
  #h = new Heap((a, b) => a < b);
  constructor(k, nums = []) { this.k = k; nums.forEach((n) => this.add(n)); }
  add(n) {
    this.#h.push(n);
    if (this.#h.size > this.k) this.#h.pop();
    return this.#h.size < this.k ? null : this.#h.peek();
  }
}

function kClosest(points, k) {
  const dist = ([x, y]) => x * x + y * y;            // no square root needed to compare
  const h = new Heap((a, b) => dist(a) > dist(b));   // farthest on top
  for (const p of points) { h.push(p); if (h.size > k) h.pop(); }
  return Array.from({ length: h.size }, () => h.pop()).reverse();
}

class CommodityPrices {
  #byTime = new Map();
  #max = new Heap((a, b) => a.price > b.price);
  upsertCommodityPrice(time, price) {
    this.#byTime.set(time, price);
    this.#max.push({ time, price });
  }
  getMaxCommodityPrice() {
    while (this.#max.size && this.#byTime.get(this.#max.peek().time) !== this.#max.peek().price) this.#max.pop();
    return this.#max.peek()?.price ?? null;
  }
}

const stream = new KthLargest(3, [4, 5, 8, 2]);
console.log(stream.add(3), stream.add(10), stream.add(9));
console.log(kClosest([[3, 3], [5, -1], [-2, 4]], 2));

const prices = new CommodityPrices();
for (const [t, p] of [[4, 27], [6, 26], [9, 25]]) prices.upsertCommodityPrice(t, p);
const seen = [prices.getMaxCommodityPrice()];
prices.upsertCommodityPrice(4, 28); seen.push(prices.getMaxCommodityPrice());
prices.upsertCommodityPrice(4, 20); seen.push(prices.getMaxCommodityPrice());
console.log(seen);`,
      out: String.raw`4 5 8
[ [ 3, 3 ], [ -2, 4 ] ]
[ 27, 28, 26 ]` }],
    traps: ["Returning 28 at the end: the update `(4, 20)` replaced the old price at time 4.", "`nums.sort()` without a comparator sorts as text.", "Sorting the whole stream on every `add`."],
    qa: [
      { q: 'Heap or sort for kth largest?', a: "Sort is O(n log n) and fine for a single small array. A heap of size k is O(n log k) and works on a stream. Quickselect is O(n) on average if the whole array is in memory." },
      { q: 'What does lazy deletion cost?', a: "Old entries stay in the heap until they reach the top, so memory grows with the number of updates, not of timestamps. If that matters, rebuild the heap from the map now and then, or use a balanced tree." },
    ],
    related: ['machine-lru', 'machine-sort'],
  },
  {
    id: 'dsa-intervals', cat: 'dsa', icon: '🎬', title: 'Intervals: overlaps and cinema scheduling',
    tagline: 'Sort by time, then walk once while remembering where the last one ended.',
    ask: "Tasks: \"Remove the fewest intervals so none overlap\" and \"A one-screen cinema is open 10 am to 11 pm: `canSchedule(movie, schedule)`\", followed by replacing a movie and adding revenue.",
    idea: [
      "Two intervals overlap when `a.start < b.end && b.start < a.end`. Using `<` and not `<=` lets one start exactly when another ends.",
      "**Non-overlapping:** to keep as many as possible, sort by **end** and take every interval that starts after the last one you kept. Ending earliest leaves the most room.",
      "**Cinema:** sort the shows, then look at the gaps: from opening to the first show, between shows, and from the last show to closing. Keep times as **minutes** so that arithmetic is easy.",
    ],
    codes: [{
      title: 'Solutions + tests', src: String.raw`function eraseOverlaps(intervals) {
  let end = -Infinity, removed = 0;
  for (const [s, e] of [...intervals].sort((a, b) => a[1] - b[1])) {
    if (s >= end) end = e; else removed++;
  }
  return removed;
}

const OPEN = 10 * 60, CLOSE = 23 * 60;
const at = (h, m = 0) => h * 60 + m;
const hhmm = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

// the earliest start where a movie of this length fits, or null
function canSchedule(minutes, shows) {
  let free = OPEN;
  for (const s of [...shows].sort((a, b) => a.start - b.start)) {
    if (s.start - free >= minutes) break;
    free = Math.max(free, s.end);
  }
  return free + minutes <= CLOSE ? free : null;
}

// follow-up: which show is best replaced by the new movie?
function bestReplacement(movie, shows) {
  let best = null;
  shows.forEach((old, i) => {
    const start = canSchedule(movie.minutes, shows.filter((_, j) => j !== i));
    const gain = movie.revenue - old.revenue;
    if (start !== null && gain > (best?.gain ?? 0)) best = { replace: old.name, start: hhmm(start), gain };
  });
  return best;
}

console.log(eraseOverlaps([[1, 2], [2, 3], [3, 4], [1, 3]]), eraseOverlaps([[1, 100], [2, 3], [4, 5]]));

const shows = [
  { name: 'A', start: at(10), end: at(12), revenue: 500 },
  { name: 'B', start: at(13), end: at(16), revenue: 300 },
  { name: 'C', start: at(17), end: at(22), revenue: 900 },
];
console.log(hhmm(canSchedule(60, shows)), canSchedule(61, shows), hhmm(canSchedule(30, [])), canSchedule(14 * 60, []));
console.log(bestReplacement({ minutes: 150, revenue: 800 }, shows));
console.log(bestReplacement({ minutes: 150, revenue: 100 }, shows));`,
      out: String.raw`1 1
12:00 null 10:00 null
{ replace: 'B', start: '12:00', gain: 500 }
null` }],
    traps: ["Using `<=` in the overlap test, so back-to-back shows are refused.", "Forgetting the gap before the first show and after the last one.", "Sorting by start in the non-overlapping problem: one long early interval then blocks many short ones."],
    qa: [
      { q: 'What should you ask about the cinema follow-ups?', a: "May the other shows be moved? Is one show replaced or several? Is revenue per show or per seat sold? The answers change the problem, so ask before coding." },
      { q: 'What if you must choose the set of movies that earns the most?', a: "That is weighted interval scheduling. Sort by end; for each show take the better of skipping it, or its revenue plus the best total that ends before it starts (found by binary search). O(n log n)." },
    ],
    related: ['machine-sort', 'dsa-heap'],
  },
  {
    id: 'dsa-graphs', cat: 'dsa', icon: '🕸️', title: 'Graphs & grids: clone, course order, word search',
    tagline: 'Depth-first or breadth-first, plus a memory of where you have been.',
    ask: "Tasks: \"Clone a graph\", \"Course schedule\" (topological sort) and \"Find a word in a grid and return the coordinates\".",
    idea: [
      "**Clone:** keep a `Map` from original node to copy. Put the copy in the map **before** visiting the neighbours, so that a cycle finds it and stops.",
      "**Course schedule:** count the prerequisites of each course. Start with those that have none; taking one lowers the count of those that depend on it (Kahn's algorithm). If some are never reached, there is a **cycle**.",
      "**Word search:** from every cell, go depth first. Mark the cell while it is on the current path and unmark it on the way back. Ask which moves are allowed: four directions, or only right and down.",
    ],
    codes: [{
      title: 'Solutions + tests', src: String.raw`function cloneGraph(node, copies = new Map()) {
  if (!node) return null;
  if (copies.has(node)) return copies.get(node);
  const copy = { val: node.val, neighbors: [] };
  copies.set(node, copy);                                   // before the recursion
  copy.neighbors = node.neighbors.map((n) => cloneGraph(n, copies));
  return copy;
}

function courseOrder(n, prereqs) {                          // [course, needs]
  const next = Array.from({ length: n }, () => []);
  const waiting = new Array(n).fill(0);
  for (const [course, needs] of prereqs) { next[needs].push(course); waiting[course]++; }
  const order = [...waiting.keys()].filter((i) => !waiting[i]);
  for (const c of order) {                                  // the array grows while we read it
    for (const d of next[c]) if (--waiting[d] === 0) order.push(d);
  }
  return order.length === n ? order : null;                 // null: there is a cycle
}

const ALL = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const RIGHT_DOWN = [[0, 1], [1, 0]];

function findWord(grid, word, moves = ALL) {
  const used = new Set(), path = [];
  const walk = (r, c, i) => {
    if (grid[r]?.[c] !== word[i] || used.has(r + ',' + c)) return false;
    used.add(r + ',' + c); path.push([r, c]);
    if (i === word.length - 1 || moves.some(([dr, dc]) => walk(r + dr, c + dc, i + 1))) return true;
    used.delete(r + ',' + c); path.pop();                   // back up and try another way
    return false;
  };
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) if (walk(r, c, 0)) return path;
  return null;
}

const a = { val: 1, neighbors: [] }, b = { val: 2, neighbors: [a] };
a.neighbors.push(b);
const copy = cloneGraph(a);
console.log(copy !== a, copy.neighbors[0] !== b, copy.neighbors[0].neighbors[0] === copy);
console.log(courseOrder(4, [[1, 0], [2, 0], [3, 1], [3, 2]]), courseOrder(2, [[1, 0], [0, 1]]));

const grid = ['cat', 'xrt', 'yzs'];
console.log(findWord(grid, 'carts'), findWord(grid, 'tac'));
console.log(findWord(grid, 'tac', RIGHT_DOWN), findWord(grid, 'cc'));`,
      out: String.raw`true true true
[ 0, 1, 2, 3 ] null
[ [ 0, 0 ], [ 0, 1 ], [ 1, 1 ], [ 1, 2 ], [ 2, 2 ] ] [ [ 0, 2 ], [ 0, 1 ], [ 0, 0 ] ]
null null` }],
    traps: ["Putting the copy in the map after the neighbours, which recurses forever on a cycle.", "Forgetting to unmark a cell when backtracking.", "Using `shift()` for the queue on a large graph: every call moves the whole array."],
    qa: [
      { q: 'BFS or DFS for a shortest path in a grid?', a: "BFS, when every step costs the same: it reaches cells in order of distance. DFS finds a path, not necessarily the shortest." },
      { q: 'How do you detect a cycle in a directed graph?', a: "With Kahn's algorithm, fewer than n nodes come out. With DFS, you meet a node that is still on the current path." },
    ],
    related: ['machine-bfs-dfs', 'machine-clone'],
  },
  {
    id: 'dsa-dp', cat: 'dsa', icon: '🧩', title: 'Dynamic programming & binary search',
    tagline: 'Reuse answers to smaller problems, or throw away half of the search space at every step.',
    ask: "Tasks: \"Word break\", \"maximum product subarray\" and \"median of two sorted arrays\" (expected in O(log n)).",
    idea: [
      "**Word break:** `ok[i]` means the first `i` characters can be split into words. It is true if some earlier `ok[j]` is true and `s.slice(j, i)` is a word.",
      "**Maximum product:** a negative number turns the smallest product into the largest, so carry **both** the highest and the lowest product ending here.",
      "**Median of two sorted arrays:** cut both so that the left parts hold half of all values. Binary search the cut in the **shorter** array until every left value is at most every right value.",
    ],
    codes: [{
      title: 'Solutions + tests', src: String.raw`function wordBreak(s, words) {
  const dict = new Set(words);
  const ok = [true];
  for (let i = 1; i <= s.length; i++) {
    for (let j = 0; j < i && !ok[i]; j++) ok[i] = ok[j] === true && dict.has(s.slice(j, i));
  }
  return ok[s.length] === true;
}

function maxProduct(nums) {
  let high = nums[0], low = nums[0], best = nums[0];
  for (const n of nums.slice(1)) {
    const options = [n, high * n, low * n];
    high = Math.max(...options);
    low = Math.min(...options);
    best = Math.max(best, high);
  }
  return best;
}

function median(a, b) {
  if (a.length > b.length) return median(b, a);
  const total = a.length + b.length, half = (total + 1) >> 1;
  let lo = 0, hi = a.length;
  while (lo <= hi) {
    const i = (lo + hi) >> 1, j = half - i;               // i values from a, j from b
    const aL = a[i - 1] ?? -Infinity, aR = a[i] ?? Infinity;
    const bL = b[j - 1] ?? -Infinity, bR = b[j] ?? Infinity;
    if (aL > bR) hi = i - 1;
    else if (bL > aR) lo = i + 1;
    else return total % 2 ? Math.max(aL, bL) : (Math.max(aL, bL) + Math.min(aR, bR)) / 2;
  }
}

console.log(wordBreak('applepenapple', ['apple', 'pen']), wordBreak('catsandog', ['cats', 'dog', 'sand', 'and', 'cat']));
console.log(maxProduct([2, 3, -2, 4]), maxProduct([-2, 3, -4]), maxProduct([-2, 0, -1]));
console.log(median([1, 3], [2]), median([1, 2], [3, 4]), median([], [7]));`,
      out: String.raw`true false
6 24 0
2 2.5 7` }],
    traps: ["Greedy matching in word break: taking the longest word first can leave a tail that cannot be split.", "Keeping only the maximum in the product problem.", "Merging both arrays for the median: correct, but O(n + m) where O(log) was asked."],
    qa: [
      { q: 'How do you recognise a dynamic programming problem?', a: "The answer is built from answers to smaller versions of the same problem, and those smaller versions repeat. Say what one cell of the table means before writing code." },
      { q: 'What is the complexity of this word break?', a: "O(n²) pairs of positions, and each `slice` costs up to n. Limiting `j` to the longest word length makes it much faster in practice." },
    ],
    related: ['machine-memo', 'dsa-window'],
  },
];
