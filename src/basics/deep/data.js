/* Lessons 8–10: shapes of data. */
import { N } from '../../aws/content/helpers.js';

const person = (id, c, r, sub = '') => N(id, c, r, '👤', id, sub);
const LIST = () => [N('q', 0, 0, '🔎', 'Looking for', 'eli'), person('ann', 0, 1), person('bo', 1, 1), person('cy', 2, 1), person('dee', 3, 1), person('eli', 3, 2), person('fay', 2, 2), person('gus', 1, 2)];
const num = (v, c, r) => N(`n${v}`, c, r, '🔢', String(v), '');
const NUMBERS = () => [num(3, 0, 0.4), num(8, 1, 0.4), num(12, 2, 0.4), num(19, 3, 0.4), num(23, 0, 1.6), num(31, 1, 1.6), num(44, 2, 1.6), num(52, 3, 1.6)];
const key = (id, c, hash) => N(id, c, 0, '🔑', id, `hash ${hash}`);
const cache = (id, c, extra) => N(id, c, 2, '🗃️', `Server ${id.slice(1)}`, 'cache', extra);
const RING = () => [key('ann', 0.5, 10), key('bo', 1.5, 7), key('cy', 2.5, 9), cache('s0', 0), cache('s1', 1), cache('s2', 2), cache('s3', 3, { hidden: true })];

const dataStructures = {
  watch: [
    {
      title: 'Find "eli" among seven names',
      intro: 'The same names, arranged three ways.',
      modes: [
        {
          id: 'without', label: '📜 List',
          scene: {
            nodes: LIST(),
            steps: [
              { say: 'A list is items in a row. Start at the front: is it ann? No.', set: { ann: 'hot' } },
              { say: 'bo? No.', set: { ann: 'dim', bo: 'hot' } },
              { say: 'cy? No.', set: { bo: 'dim', cy: 'hot' } },
              { say: 'dee? No.', set: { cy: 'dim', dee: 'hot' } },
              { say: 'eli, after 5 checks. With a million names it takes half a million on average.', set: { dee: 'dim', eli: 'ok' } },
            ],
          },
        },
        {
          id: 'map', label: '🌳 Sorted tree',
          scene: {
            nodes: [person('dee', 1.5, 0, 'top'), person('bo', 0.5, 1), person('fay', 2.5, 1), person('ann', 0, 2), person('cy', 1, 2), person('eli', 2, 2), person('gus', 3, 2)],
            steps: [
              { say: 'A sorted tree keeps earlier names to the left and later ones to the right. Start at the top.', set: { dee: 'hot' } },
              { say: 'eli comes after dee, so go right. The whole left side is thrown away unread.', go: [['dee', 'fay', 'after', 'info']], set: { dee: '', fay: 'hot', bo: 'dim', ann: 'dim', cy: 'dim' } },
              { say: 'eli comes before fay, so go left.', go: [['fay', 'eli', 'before', 'info']], set: { fay: '', eli: 'hot', gus: 'dim' } },
              { say: 'Found in 3 checks. A million names need only about 20.', set: { eli: 'ok' } },
            ],
          },
        },
        {
          id: 'with', label: '🗂️ Hash table',
          scene: {
            nodes: [N('q', 0, 0, '🔎', 'Looking for', 'eli'), N('h', 1.5, 0, '🧮', 'hash(name)', 'gives 0 to 3'), N('b0', 0, 2, '🪣', 'Bucket 0', 'bo, fay'), N('b1', 1, 2, '🪣', 'Bucket 1', 'cy'), N('b2', 2, 2, '🪣', 'Bucket 2', 'ann, eli'), N('b3', 3, 2, '🪣', 'Bucket 3', 'dee, gus')],
            steps: [
              { say: 'A hash table does not search. It calculates where the name must be.', go: [['q', 'h', 'eli', 'info']], set: { h: 'hot' } },
              { say: 'hash("eli") gives bucket 2.', go: [['h', 'b2', '2', 'ok']], set: { h: { sub: 'eli → 2' } } },
              { say: 'Look only in bucket 2. Two names landed there (a collision), so check both.', set: { b2: 'hot', b0: 'dim', b1: 'dim', b3: 'dim' } },
              { say: 'Found in about one step, with 7 names or 7 million. The price: no order, so no "names from c to f".', set: { b2: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'What each one costs',
      p: ['`O(1)` means "same work however much data"; `O(n)` grows in step with it. The next lesson explains the notation.'],
      table: {
        head: ['Structure', 'Find', 'Add', 'Order kept', 'Typical use'],
        rows: [
          ['Array', 'O(n) by value, O(1) by position', 'O(1) at the end, O(n) in the middle', 'As inserted', 'Rows to show'],
          ['Hash table', 'O(1) on average', 'O(1) on average', 'Not by key', 'Lookups, removing duplicates'],
          ['Balanced tree', 'O(log n)', 'O(log n)', 'Sorted', 'Database indexes, ranges'],
          ['Heap', 'Smallest in O(1)', 'O(log n)', 'Only the top', 'Priority queues, timers'],
          ['Queue', 'Front only', 'O(1)', 'Arrival', 'Jobs, messages'],
        ],
      },
    },
    {
      h: 'Choosing in real code',
      code: {
        title: 'Match the structure to the question', lang: 'js', src: `// "Have I seen this id?"  →  a Set
const seen = new Set();
const fresh = events.filter((e) => !seen.has(e.id) && seen.add(e.id));

// "Which user placed this order?"  →  a Map
const userById = new Map(users.map((u) => [u.id, u]));
const name = userById.get(order.userId)?.name;

// "Handle them in the order they arrived"  →  a queue
// "Always take the most urgent next"       →  a heap (priority queue)`,
      },
    },
    {
      h: 'Two more you will meet',
      list: [
        ['Graph', 'Things and the connections between them: friends, roads, package dependencies.'],
        ['Trie', 'A tree with one letter per step. It finds every word starting with "ca", as autocomplete does.'],
      ],
    },
  ],
  mistakes: [
    ['`array.find` or `includes` inside a loop', 'Every turn walks the whole array. Build a `Map` or `Set` once, then look up.'],
    ['A plain object as a map for keys users type', 'Names such as `__proto__` or `constructor` behave strangely. Use a `Map`.'],
    ['`shift()` on a very large array used as a queue', 'It can move every remaining item. Use a proper queue for busy paths.'],
  ],
  asked: [
    ['How does a hash table handle two keys in one bucket?', 'Either each bucket holds a small list (chaining), or the table looks for the next free slot (open addressing). When it gets crowded it grows and re-places the keys, so lookups stay about one step.'],
    ['Why do databases index with B-trees rather than hash tables?', 'A tree keeps keys sorted, so it serves ranges, `ORDER BY` and prefixes as well as exact matches. Its wide nodes also mean very few disk reads.'],
    ['Stack or queue: a use for each?', 'Stack (newest first): function calls, undo, the back button. Queue (oldest first): jobs, messages, requests waiting for a worker.'],
  ],
  checks: [
    { q: 'Scores arrive by the million and you must always know the top 10. What fits?', options: ['Sort everything each time', 'A small heap holding the current top 10', 'A hash table', 'A stack'], answer: 1, why: 'The heap keeps the weakest of the ten on top, so each new score is compared once and swapped in only if it beats it.' },
  ],
};

const bigO = {
  watch: [
    {
      title: 'Find 44: walk, or halve',
      modes: [
        {
          id: 'without', label: '🚶 One by one',
          scene: {
            nodes: NUMBERS(),
            steps: [
              { say: 'Start at the beginning. Is it 3? No.', set: { n3: 'hot' } },
              { say: '8, 12, 19, 23, 31: all no. Six checks so far.', set: { n3: 'dim', n8: 'dim', n12: 'dim', n19: 'dim', n23: 'dim', n31: 'dim' } },
              { say: '44, found at the seventh check.', set: { n44: 'ok' } },
              { say: 'Double the list and the walk doubles. That is O(n).' },
            ],
          },
        },
        {
          id: 'with', label: '✂️ Halve each time',
          scene: {
            nodes: NUMBERS(),
            steps: [
              { say: 'The list is sorted. Look in the middle: 19. 44 is bigger, so everything up to 19 is out.', set: { n19: 'hot', n3: 'dim', n8: 'dim', n12: 'dim' } },
              { say: 'The middle of what is left: 31. Still too small, so 23 and 31 are out.', set: { n19: 'dim', n23: 'dim', n31: 'hot' } },
              { say: 'The middle again: 44. Found in three checks.', set: { n31: 'dim', n44: 'ok' } },
              { say: 'Double the list and you need just one more check. That is O(log n). It works only on sorted data.' },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Reading Big-O from code',
      code: {
        title: 'What each line costs', lang: 'js', src: `users[0];                                  // O(1)        one step
users.find((u) => u.id === 7);             // O(n)        may look at them all
users.toSorted((a, b) => a.age - b.age);   // O(n log n)  a good sort

for (const a of users)                     // O(n²)       n × n
  for (const b of users) compare(a, b);

for (let i = n; i > 1; i = i / 2) {}       // O(log n)    halves each turn`,
      },
    },
    {
      h: 'Three rules for working it out',
      list: [
        ['Ignore constants', 'Two passes over the data is still O(n).'],
        ['Keep the biggest part', 'A sort followed by one pass is O(n log n).'],
        ['Different inputs get different letters', 'Every order against every user is O(orders × users).'],
      ],
    },
    {
      h: 'Steps as the data grows',
      table: {
        head: ['Items', 'O(log n)', 'O(n)', 'O(n²)'],
        rows: [
          ['1,000', '10', '1,000', '1 million'],
          ['1 million', '20', '1 million', '1 trillion'],
          ['1 billion', '30', '1 billion', 'far too many to run'],
        ],
      },
      after: ['Big-O describes growth, not speed. For twenty items a plain loop often beats a clever structure.'],
    },
  ],
  mistakes: [
    ['A loop hiding inside a loop', '`includes`, `indexOf`, `find` and `filter` are loops. Inside `map`, they make O(n²).'],
    ['Copying the whole array on every turn', '`reduce((all, x) => [...all, x], [])` copies more each time, so it is O(n²). Push into one array.'],
    ['Thinking O(1) means fast', 'One network call is O(1) and can take 100 ms. A million in-memory steps can take less.'],
  ],
  asked: [
    ['How would you speed up a nested loop that matches two lists?', 'Build a `Map` from one list first (O(m)), then walk the other once, looking each item up (O(n)). Time drops from O(n × m) to O(n + m), at the cost of memory for the map.'],
    ['What does "amortised O(1)" mean?', 'Most operations are cheap and a rare one is expensive, but averaged over many it is constant. Adding to an array occasionally copies everything into a bigger block, yet the average stays O(1).'],
    ['When is O(n²) acceptable?', 'When n is small and will stay small, and the simple code is easier to read. Say what the limit is.'],
  ],
  checks: [
    { q: '`items.filter((x) => banned.includes(x))`, with n items and m banned words. Cost?', options: ['O(1)', 'O(n + m)', 'O(n × m)', 'O(log n)'], answer: 2, why: '`includes` walks the banned list for each item. Put the banned words in a `Set` and it becomes O(n + m).' },
  ],
};

const hashing = {
  watch: [
    {
      title: 'Add a fourth cache server',
      intro: 'Three keys, three servers, and then one more.',
      modes: [
        {
          id: 'without', label: '➗ hash % N',
          scene: {
            nodes: RING(),
            steps: [
              { say: 'Each key goes to server number hash % 3.', go: [['ann', 's1', null, 'ok'], ['bo', 's1', null, 'ok'], ['cy', 's0', null, 'ok']], set: { ann: { sub: '10 % 3 = 1' }, bo: { sub: '7 % 3 = 1' }, cy: { sub: '9 % 3 = 0' } } },
              { say: 'Traffic grows, so you add a fourth server.', show: ['s3'], set: { s3: 'ok' } },
              { say: 'The sum is now hash % 4, and all three keys point somewhere new.', go: [['ann', 's2', null, 'bad'], ['bo', 's3', null, 'bad'], ['cy', 's1', null, 'bad']], set: { ann: { sub: '10 % 4 = 2' }, bo: { sub: '7 % 4 = 3' }, cy: { sub: '9 % 4 = 1' } } },
              { say: 'Their data is not there, so requests fall through to the database. About 75% of all keys move like this.', set: { s1: { s: 'bad', sub: 'miss' }, s2: { s: 'bad', sub: 'miss' }, s3: { s: 'bad', sub: 'miss' } } },
            ],
          },
        },
        {
          id: 'with', label: '⭕ Consistent hashing',
          scene: {
            nodes: RING(),
            steps: [
              { say: 'Servers and keys are both placed round a ring. A key belongs to the next server clockwise.', go: [['ann', 's1', null, 'ok'], ['bo', 's1', null, 'ok'], ['cy', 's0', null, 'ok']] },
              { say: 'Add server 3. It takes over only the stretch of ring just before its spot.', show: ['s3'], set: { s3: 'ok' } },
              { say: 'Here only bo moves. ann and cy stay where their data already is.', go: [['bo', 's3', null, 'info']], set: { bo: 'hot', ann: 'ok', cy: 'ok' } },
              { say: 'On average about a quarter of keys move instead of three quarters, and the database barely notices.', set: { bo: 'ok', s0: 'ok', s1: 'ok', s2: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Where you will meet it',
      table: {
        head: ['Use', 'What is hashed', 'Kind of hash'],
        rows: [
          ['Hash tables', 'The key', 'Fast'],
          ['Sharding, load balancing', 'A user id or key', 'Fast, evenly spread'],
          ['Build file names', 'The file contents: `main.4f3a9c.js`', 'Fast'],
          ['Checking a download', 'The whole file', 'Secure (SHA-256)'],
          ['Storing passwords', 'Password and salt', 'Deliberately slow (Argon2, bcrypt, scrypt)'],
        ],
      },
    },
    {
      h: 'See it for yourself',
      code: {
        title: 'SHA-256 in Node.js', lang: 'js', src: `import { createHash } from 'node:crypto';
const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

sha('hello');   // '2cf24dba5fb0a30e'
sha('hello');   // '2cf24dba5fb0a30e'   same input, same output
sha('Hello');   // '185f8db32271fe25'   one letter differs, everything differs`,
      },
    },
    {
      h: 'Why passwords need a different kind',
      p: [
        'A **salt** is a random value stored with each user and mixed into the hash. Two people with the same password then have different hashes, and lists of precomputed hashes are useless.',
        'Fast hashes are a gift to an attacker, who can try billions of guesses a second on graphics cards. A password hash is designed to be slow and to use a lot of memory, so each guess is expensive.',
      ],
    },
  ],
  mistakes: [
    ['Using SHA-256 alone for passwords', 'It is secure as a fingerprint but far too fast to resist guessing.'],
    ['Assuming two inputs never collide', 'With short hashes they do. Compare the real key after finding the bucket.'],
    ['Thinking a hashed phone number is anonymous', 'There are few enough phone numbers to hash them all and match. The same goes for any small set of values.'],
  ],
  asked: [
    ['What is a collision?', 'Two different inputs with the same hash. They must exist, because there are more possible inputs than outputs. Good secure hashes make one practically impossible to find.'],
    ['How does consistent hashing work, and what are virtual nodes?', 'Keys and servers are hashed onto a ring; each key belongs to the next server round it. Giving each server many points on the ring (virtual nodes) spreads the load evenly, including when one leaves.'],
    ['How should passwords be stored?', 'With a password hashing function (Argon2id, scrypt or bcrypt), a unique salt per user and a cost tuned so one check takes a noticeable fraction of a second or less. Never encrypted, never plain.'],
  ],
  checks: [
    { q: 'Two users both choose `summer2024`. With a salt per user, their stored hashes are…', options: ['Identical', 'Different', 'Reversible', 'Empty'], answer: 1, why: 'The salt is part of the input, so the outputs differ, and cracking one does not reveal the other.' },
  ],
};

export default { 'data-structures': dataStructures, 'big-o': bigO, hashing };
