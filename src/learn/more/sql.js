/* SQL track, deep-dive lessons for topics that were only mentioned inside a broader lesson.
   `after` = id of the lesson this one follows in the learning order. */
const P = (id, label, kind) => ({ id, label, kind });

export const SQL_MORE = [
  {
    id: 'correlated-subqueries', after: 'subqueries-cte', cat: 'query', icon: '🔄', title: 'Correlated Subqueries',
    tagline: 'An inner query that asks a new question for every outer row.',
    covers: ['Correlated Subqueries', 'EXISTS vs IN'],
    definition: 'A **correlated subquery** refers to a column of the outer query, so its answer depends on *which outer row is being looked at*. A **non-correlated** subquery stands alone: it can be run once and its result reused for every row.',
    realWorld: { title: 'orders above a customer\'s own average', text: 'Fraud teams look for orders far bigger than *that customer\'s* usual spend. A single global average is useless here: ₹5,000 is normal for one shopper and alarming for another. The subquery must know which customer it is judging, which is exactly what correlation provides.' },
    problem: 'Find every order that is larger than the average order **of the same customer**. One `AVG` over the whole table gives the wrong answer, because each row needs its own average.',
    sim: { sims: [
      { label: 'Correlated: once per row',
        code: 'SELECT o.id, o.total\nFROM orders o\nWHERE o.total > (\n  SELECT AVG(i.total)\n  FROM orders i\n  WHERE i.customer_id = o.customer_id\n);',
        panels: [P('outer', 'Outer row', 'queue'), P('inner', 'Inner query for this row', 'list'), P('out', 'Result', 'log')],
        steps: [
          { l: 2, say: 'The outer query walks through `orders`. There are four rows, from two customers.', set: { outer: ['#1 Asha 100', '#2 Asha 300', '#3 Ravi 900', '#4 Ravi 500'] } },
          { l: [4, 5, 6], say: 'Row #1 belongs to Asha, so `o.customer_id` is filled in with **Asha** and the inner query runs.', set: { outer: ['!#1 Asha 100', '#2 Asha 300', '#3 Ravi 900', '#4 Ravi 500'], inner: ['customer = Asha', '!AVG(100, 300) = 200'] } },
          { l: 3, say: '`100 > 200` is false. Row #1 is dropped.', set: { outer: ['~#1 Asha 100', '#2 Asha 300', '#3 Ravi 900', '#4 Ravi 500'] } },
          { l: [3, 6], say: 'Row #2: the inner question is asked **again** for Asha. `300 > 200` is true, so the row is kept.', set: { outer: ['~#1 Asha 100', '!#2 Asha 300', '#3 Ravi 900', '#4 Ravi 500'], out: ['#2 · 300'] } },
          { l: [4, 5, 6], say: 'Row #3 is Ravi, so the inner query now computes a different average.', set: { outer: ['~#1 Asha 100', '~#2 Asha 300', '!#3 Ravi 900', '#4 Ravi 500'], inner: ['customer = Ravi', '!AVG(900, 500) = 700'], out: ['#2 · 300', '!#3 · 900'] } },
          { l: 3, say: 'Row #4 fails: `500 > 700` is false. Logically the inner query ran **four times**, once per outer row. On a million rows without an index, that is a million scans.', set: { outer: ['~#1 Asha 100', '~#2 Asha 300', '~#3 Ravi 900', '~#4 Ravi 500'], out: ['#2 · 300', '#3 · 900'] } },
        ] },
      { label: 'Rewritten with a CTE',
        code: 'WITH avgs AS (\n  SELECT customer_id, AVG(total) AS a\n  FROM orders GROUP BY customer_id\n)\nSELECT o.id, o.total\nFROM orders o\nJOIN avgs ON avgs.customer_id = o.customer_id\nWHERE o.total > avgs.a;',
        panels: [P('cte', 'avgs (computed once)', 'list'), P('out', 'Result', 'log')],
        steps: [
          { l: [1, 2, 3], say: 'Compute **all** the averages in a single pass over the table.', set: { cte: ['!Asha → 200', '!Ravi → 700'] } },
          { l: [6, 7], say: 'Join each order to its customer\'s average. This is a cheap lookup in a tiny result.', set: { cte: ['Asha → 200', 'Ravi → 700'] } },
          { l: 8, say: 'Same answer, but the table was read twice in total instead of once per row.', set: { out: ['#2 · 300', '#3 · 900'] } },
        ] },
      { label: 'EXISTS stops early',
        code: 'SELECT c.name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.id\n);',
        panels: [P('probe', 'Orders index for this customer', 'queue'), P('out', 'Result', 'log')],
        steps: [
          { l: 2, say: 'Take the customer Asha. She has 5,000 orders.', set: { probe: ['order 1', 'order 2', '…', 'order 5000'] } },
          { l: [4, 5], say: 'The inner query finds **one** match and stops. `EXISTS` only asks "is there at least one?", so the other 4,999 are never read.', set: { probe: ['!order 1 ✓', '~order 2', '~…', '~order 5000'], out: ['Asha'] } },
          { l: 3, say: 'Zoya has no orders. The index says so immediately and she is left out. `NOT EXISTS` would return exactly her.', set: { probe: [], out: ['Asha'] } },
        ] },
    ] },
    idea: [
      'Read a correlated subquery as a **nested loop**: *for each outer row, substitute its values into the inner query, run it, and use the answer*. The giveaway is a column inside the brackets that belongs to a table declared outside them. If you can copy the inner query out and run it by itself, it is not correlated.',
      'The cost is roughly **outer rows × cost of one inner run**. With an index on the correlated column (`orders.customer_id` here) each run is a quick seek and the query may be perfectly fine. Without it, each run is a full scan and time grows with the *square* of the table.',
      'Optimisers can rewrite many of these for you. MySQL 8 turns `IN` and `EXISTS` into **semi-joins**, and since 8.0.24 can convert some correlated scalar subqueries into derived tables. Do not guess: `EXPLAIN` shows `DEPENDENT SUBQUERY` when the inner part still depends on each outer row.',
      'Three rewrites cover most cases. Comparing with a group value: a **CTE or derived table** plus a join. Comparing with neighbours or a per-group rank: a **window function** such as `AVG(total) OVER (PARTITION BY customer_id)`. Checking for presence: `EXISTS`, which is short, clear and stops at the first match.',
    ],
    remember: ['Inner query uses an outer column = correlated.', 'Logical cost = outer rows × inner cost.', 'Index the correlated column first.', '`EXISTS` stops at the first match.'],
    pitfalls: ['`NOT IN (subquery)` returns nothing if the subquery contains a single `NULL`. Use `NOT EXISTS`.', 'A scalar subquery that returns two rows is a runtime error, not a warning.', 'Putting several correlated subqueries in the `SELECT` list: this is N+1 hidden inside SQL.'],
    code: { title: 'The same question with a window function', lang: 'sql', src: `-- one pass, no self-join
SELECT id, customer_id, total
FROM (
  SELECT id, customer_id, total,
         AVG(total) OVER (PARTITION BY customer_id) AS cust_avg
  FROM orders
) t
WHERE total > cust_avg;

-- customers who never ordered (NULL-safe)
SELECT c.id, c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
);` },
    interview: [
      { q: 'What is the difference between a subquery and a correlated subquery?', a: 'A plain subquery is independent, so it can be evaluated once. A correlated subquery references a column from the outer query, so logically it is evaluated for every outer row.' },
      { q: 'EXISTS or IN: which is faster?', a: 'In modern MySQL and PostgreSQL both usually become the same semi-join, so check the plan. The real difference is `NOT IN` against `NOT EXISTS`: `NOT IN` returns no rows if the list has a `NULL`, and `NOT EXISTS` does not have that trap.' },
      { q: 'How would you speed up a slow correlated subquery?', a: 'Look at `EXPLAIN` for `DEPENDENT SUBQUERY`, add an index on the correlated column, and if it is still slow, rewrite it as a join to a pre-aggregated CTE or as a window function.' },
    ],
    quiz: { q: 'Which clue tells you a subquery is correlated?', options: ['It uses an aggregate function', 'It refers to a column from the outer query', 'It is inside a WHERE clause', 'It returns one value'], answer: 1, why: 'The reference to the outer row is what forces a separate evaluation per row. Aggregates and position do not matter.' },
  },

  {
    id: 'pagination', after: 'select-basics', cat: 'basics', icon: '📖', title: 'Pagination: OFFSET vs Keyset',
    tagline: 'Page 1 is always fast. Page 50,000 shows whether you chose well.',
    covers: ['Pagination', 'Keyset (cursor) pagination'], lab: 'pagination',
    definition: '**Pagination** returns a long result in slices. **OFFSET pagination** skips a *number of rows*; **keyset** (cursor or seek) pagination continues *after the last row seen*, using its sort values.',
    realWorld: { title: 'an infinite-scroll feed', text: 'While you read page 1 of a feed, three people post. With `OFFSET 20`, everything has shifted down by three, so page 2 repeats three posts you already saw. A cursor says "give me posts older than this one", so new posts at the top cannot disturb it. That is why feeds and public APIs hand out a `next_cursor`.' },
    problem: 'An orders screen is instant on page 1 and takes many seconds on page 5,000, although both show 20 rows. Same query, same index, same row count. Why?',
    sim: { sims: [
      { label: 'OFFSET reads and discards',
        code: 'SELECT id, total FROM orders\nORDER BY id DESC\nLIMIT 3 OFFSET 6;',
        panels: [P('idx', 'Index on id (newest first)', 'queue'), P('work', 'Rows read', 'log'), P('out', 'Returned', 'list')],
        steps: [
          { l: 2, say: 'The index already has rows in the right order, so no sorting is needed.', set: { idx: ['99', '98', '97', '96', '95', '94', '93', '92', '91'] } },
          { l: 3, say: '`OFFSET 6` does not jump. An index knows values, not positions, so the database must **walk** past six entries.', set: { idx: ['!99', '!98', '!97', '!96', '!95', '!94', '93', '92', '91'], work: ['6 read and thrown away'] } },
          { l: 3, say: 'Now it reads the three rows you asked for. Total work: 9 rows to return 3.', set: { idx: ['~99', '~98', '~97', '~96', '~95', '~94', '!93', '!92', '!91'], work: ['6 read and thrown away', '3 read and kept'], out: ['93', '92', '91'] } },
          { l: 3, say: 'At `OFFSET 1000000` it reads 1,000,003 rows to return 3. Cost grows with the page number.', set: { work: ['!1 000 000 thrown away', '3 kept'] } },
        ] },
      { label: 'Keyset seeks',
        code: 'SELECT id, total FROM orders\nWHERE id < 94      -- last id of the previous page\nORDER BY id DESC\nLIMIT 3;',
        panels: [P('idx', 'Index on id (newest first)', 'queue'), P('work', 'Rows read', 'log'), P('out', 'Returned', 'list')],
        steps: [
          { l: 2, say: 'The client sends back the last id it saw: 94. Now we have a **value**, which is what a B+ tree is good at finding.', set: { idx: ['99', '98', '97', '96', '95', '!94', '93', '92', '91'] } },
          { l: 2, say: 'The index descends straight to 94 in about three page reads. Rows 99 to 95 are never touched.', set: { idx: ['~99', '~98', '~97', '~96', '~95', '~94', '!93', '92', '91'], work: ['1 seek'] } },
          { l: 4, say: 'Read three rows and stop. The work is the same for page 2 and page 50,000.', set: { idx: ['~99', '~98', '~97', '~96', '~95', '~94', '!93', '!92', '!91'], work: ['1 seek', '3 read and kept'], out: ['93', '92', '91'] } },
        ] },
      { label: 'Rows shift under OFFSET',
        code: '-- page 1\nSELECT id FROM posts ORDER BY id DESC LIMIT 3 OFFSET 0;\n-- someone posts #11\n-- page 2\nSELECT id FROM posts ORDER BY id DESC LIMIT 3 OFFSET 3;',
        panels: [P('t', 'posts', 'queue'), P('seen', 'What the reader sees', 'log')],
        steps: [
          { l: 2, say: 'Page 1 returns 10, 9, 8.', set: { t: ['!10', '!9', '!8', '7', '6', '5'], seen: ['page 1: 10, 9, 8'] } },
          { l: 3, say: 'A new post arrives at the top. Every row moves down one position.', set: { t: ['!11', '10', '9', '8', '7', '6', '5'] } },
          { l: 5, say: 'Page 2 skips three rows: 11, 10, 9. It starts at **8, which the reader has already seen**. A delete causes the opposite: a row is silently skipped.', set: { t: ['~11', '~10', '~9', '!8', '!7', '!6', '5'], seen: ['page 1: 10, 9, 8', '!page 2: 8 (again), 7, 6'] } },
        ] },
    ] },
    idea: [
      '`LIMIT 20 OFFSET 100000` means *produce 100,020 rows in order, then throw away the first 100,000*. An index keeps rows **sorted**, but it does not store "this is row number 100,000", so there is nothing to jump to.',
      'Keyset pagination swaps the position for a **value**. The `WHERE` clause seeks straight to the last row seen, then reads one page. It needs an index that matches the sort order, and the cost no longer depends on the page number.',
      'The sort must be **unique**, otherwise rows with equal values fall into the gap between pages. Add the primary key as a tie-breaker: `ORDER BY created_at DESC, id DESC`, and compare both columns together.',
      'Keyset has a price: you can go to *next* and *previous* but not jump to page 37, and there is no cheap total count. Use OFFSET for small admin tables where people need page numbers. Use keyset for feeds, exports, APIs and anything that grows.',
    ],
    remember: ['OFFSET cost grows with depth; keyset cost does not.', 'Always sort by a unique combination.', 'Index the exact sort columns.', 'Fetch `LIMIT n + 1` to learn whether there is a next page.'],
    pitfalls: ['`LIMIT` without `ORDER BY`: the database may return any rows, in any order.', 'Using only `created_at` as the cursor: rows sharing a timestamp are lost.', 'Running `COUNT(*)` on every page request. Cache it, estimate it, or drop it.', 'Letting a client ask for `limit=1000000`. Cap it on the server.'],
    code: { title: 'Keyset with a tie-breaker, and a deferred join', lang: 'sql', src: `CREATE INDEX idx_feed ON posts (created_at DESC, id DESC);

-- next page: rows strictly after the cursor
SELECT id, title, created_at
FROM posts
WHERE created_at < '2026-05-01 10:00:00'
   OR (created_at = '2026-05-01 10:00:00' AND id < 8123)
ORDER BY created_at DESC, id DESC
LIMIT 21;                    -- 20 to show + 1 to know if more exist

-- if you must keep page numbers: a deferred join
-- skips over the narrow index first, then fetches only 20 full rows
SELECT p.*
FROM posts p
JOIN (
  SELECT id FROM posts
  ORDER BY created_at DESC, id DESC
  LIMIT 20 OFFSET 100000
) k USING (id)
ORDER BY p.created_at DESC, p.id DESC;` },
    interview: [
      { q: 'Why is a deep OFFSET slow even with an index?', a: 'The index gives sorted order but not row positions, so the engine still walks and discards every skipped entry. If the index is not covering, it may also look up each full row before discarding it.' },
      { q: 'How do you design a cursor for an API?', a: 'Encode the sort values of the last row (for example `created_at` and `id`) in an opaque, base64 string. Return it as `next_cursor`. Being opaque lets you change the internals later without breaking clients.' },
      { q: 'When is OFFSET the right choice?', a: 'When the data is small or users rarely go deep, and they really need numbered pages: an internal admin table, for example. Simplicity wins there.' },
    ],
    quiz: { q: 'What does `LIMIT 20 OFFSET 500000` make the database do?', options: ['Jump directly to row 500,000', 'Read about 500,020 rows and discard the first 500,000', 'Read exactly 20 rows', 'Sort only 20 rows'], answer: 1, why: 'Positions are not stored in the index, so the skipped rows still have to be walked.' },
  },

  {
    id: 'clustered-covering', after: 'indexes', cat: 'speed', icon: '🗂️', title: 'Clustered, Secondary & Covering Indexes',
    tagline: 'One index is the table. The others only point to it.',
    covers: ['Clustered vs Secondary Indexes', 'Covering Indexes', 'Composite Indexes'],
    definition: 'In InnoDB the **clustered index** stores the full rows, sorted by primary key: it *is* the table. A **secondary index** stores only the indexed columns plus the primary key. An index is **covering** for a query when it already contains every column that query needs.',
    realWorld: { title: 'a phone directory and its yellow pages', text: 'The main directory is sorted by customer number and holds complete entries: that is the clustered index. The list sorted by surname only says "Rao → customer 4182", so you still open the main book at 4182. If all you wanted was the customer number, you never open the main book: that is a covering index.' },
    problem: 'You add an index on `email` and the lookup becomes fast. You add one on `status`, and the query is as slow as before. Both are B+ trees. What makes the second one so expensive?',
    sim: { sims: [
      { label: 'Primary key lookup',
        code: 'SELECT * FROM users WHERE id = 42;',
        panels: [P('tree', 'Clustered index (id → full row)', 'stack'), P('io', 'Pages read', 'log')],
        steps: [
          { l: 1, say: 'Start at the root page of the clustered index. It says which branch holds id 42.', set: { tree: ['root: 1–500 | 501–999'], io: ['root'] } },
          { l: 1, say: 'Follow the branch page.', set: { tree: ['root: 1–500 | 501–999', 'branch: 1–40 | 41–80'], io: ['root', 'branch'] } },
          { l: 1, say: 'The **leaf holds the entire row**. One descent and you are finished. Upper levels are normally in memory already.', set: { tree: ['root: 1–500 | 501–999', 'branch: 1–40 | 41–80', '!leaf: 42 | asha@x.in | Asha | active | …'], io: ['root', 'branch', '!leaf → whole row'] } },
        ] },
      { label: 'Secondary index: two trees',
        code: "SELECT * FROM users\nWHERE email = 'asha@x.in';",
        panels: [P('sec', 'Secondary index (email → id)', 'stack'), P('clu', 'Clustered index (id → row)', 'stack'), P('io', 'Pages read', 'log')],
        steps: [
          { l: 2, say: 'Descend the `email` index. Its leaf holds the email and the **primary key**, nothing more.', set: { sec: ['root', '!leaf: asha@x.in → id 42'], io: ['email index: root, leaf'] } },
          { l: 1, say: 'The query wants `*`, so the engine takes id 42 and descends the clustered index too. This second trip is called a **bookmark lookup** or table lookup.', set: { clu: ['root', 'branch', '!leaf: 42 | full row'], io: ['email index: root, leaf', '!clustered: root, branch, leaf'] } },
          { l: 1, say: 'For one row this is fine. For a filter matching 400,000 rows it means 400,000 random lookups. At that point the optimiser prefers to **scan the whole table**. That is why the `status` index did not help.', set: { io: ['1 match → 1 lookup ✓', '!400 000 matches → 400 000 lookups ✗'] } },
        ] },
      { label: 'Covering: no second trip',
        code: "CREATE INDEX idx_cov\n  ON orders (customer_id, placed_at, total);\n\nSELECT placed_at, total FROM orders\nWHERE customer_id = 7\nORDER BY placed_at;",
        panels: [P('sec', 'idx_cov leaves', 'queue'), P('clu', 'Clustered index', 'stack'), P('io', 'EXPLAIN says', 'log')],
        steps: [
          { l: [1, 2], say: 'The index has `customer_id`, `placed_at` and `total`: every column the query mentions.', set: { sec: ['6 | Jan 9 | 40', '7 | Jan 2 | 500', '7 | Feb 8 | 120', '7 | Mar 1 | 90', '8 | Jan 5 | 75'] } },
          { l: 5, say: 'Seek to customer 7. All of that customer\'s entries sit **next to each other**.', set: { sec: ['~6 | Jan 9 | 40', '!7 | Jan 2 | 500', '!7 | Feb 8 | 120', '!7 | Mar 1 | 90', '~8 | Jan 5 | 75'], io: ['key: idx_cov'] } },
          { l: [4, 6], say: 'They are already sorted by `placed_at`, and `total` is right there. No sort, and the clustered index is **never opened**.', set: { io: ['key: idx_cov', '!Extra: Using index'] } },
        ] },
    ] },
    idea: [
      'InnoDB always has exactly one clustered index. It uses the `PRIMARY KEY`; without one, the first `UNIQUE NOT NULL` key; without that, a hidden 6-byte row id. PostgreSQL is different: tables are unordered *heaps*, and every index points into the heap.',
      'Because every secondary index stores the primary key in its leaves, a **wide primary key makes every index bigger**. A random UUIDv4 key is worse again: inserts land on random pages, which splits pages and pushes useful ones out of memory. Prefer `BIGINT AUTO_INCREMENT` or a time-ordered id such as UUIDv7.',
      'Composite indexes are sorted by the first column, then the second within it, like surname then first name. This gives the **leftmost prefix rule**: `(a, b, c)` helps filters on `a`, on `a, b` and on `a, b, c`, but not on `b` alone. Put equality columns first, then the range or sort column.',
      'A covering index removes the second trip, which is often the largest saving available. `SELECT *` makes covering practically impossible, and that is the real performance reason to list your columns. The price: each extra column makes the index larger and writes slower.',
    ],
    remember: ['Clustered index = the table, sorted by primary key.', 'Secondary leaf = indexed columns + primary key.', '`Using index` in EXPLAIN means covering.', 'Equality columns first, then range or sort.'],
    pitfalls: ['Using a random UUID as the clustered key on a write-heavy table.', 'Indexing a low-selectivity column (`status`, `gender`) on its own.', 'Having both `(a)` and `(a, b)`: the first is usually redundant.', 'Confusing `Using index` (covering, good) with `Using index condition` (index condition pushdown, still visits rows).'],
    code: { title: 'Check whether an index covers a query', lang: 'sql', src: `CREATE TABLE orders (
  id          BIGINT PRIMARY KEY AUTO_INCREMENT,  -- clustered: rows live here
  customer_id BIGINT NOT NULL,
  placed_at   DATETIME NOT NULL,
  total       DECIMAL(10,2) NOT NULL,
  notes       TEXT,
  KEY idx_cov (customer_id, placed_at, total)     -- secondary
);

EXPLAIN SELECT placed_at, total FROM orders WHERE customer_id = 7;
-- key: idx_cov   Extra: Using index          <- covering

EXPLAIN SELECT placed_at, total, notes FROM orders WHERE customer_id = 7;
-- key: idx_cov   Extra: NULL                 <- one lookup per row for notes

-- id is included in every secondary index for free:
EXPLAIN SELECT id FROM orders WHERE customer_id = 7;   -- also covering` },
    interview: [
      { q: 'Why can a table have only one clustered index?', a: 'The clustered index defines how the rows themselves are stored. Rows can be physically organised in only one order, so there can be only one.' },
      { q: 'Why might MySQL ignore your index?', a: 'The filter matches a large share of the table so lookups would cost more than a scan, the leftmost column is missing from the filter, a function or type conversion wraps the column, or the statistics are out of date (`ANALYZE TABLE`).' },
      { q: 'Does a covering index help writes?', a: 'No. Every insert, and every update of an included column, must maintain it. It trades write cost and space for read speed, so add one for frequent, important queries.' },
    ],
    quiz: { q: 'What do the leaf pages of an InnoDB secondary index contain?', options: ['The full row', 'A physical disk address', 'The indexed columns and the primary key', 'Only the indexed columns'], answer: 2, why: 'The primary key is how InnoDB finds the full row in the clustered index afterwards.' },
  },

  {
    id: 'query-execution', after: 'clustered-covering', cat: 'speed', icon: '🧠', title: 'Query Execution & EXPLAIN ANALYZE',
    tagline: 'You write what you want. The optimiser decides how, and it will show you its plan.',
    covers: ['Query Execution', 'EXPLAIN / EXPLAIN ANALYZE', 'Query Optimization'],
    definition: '**Query execution** is the path from SQL text to rows: parse, resolve, optimise, execute. **`EXPLAIN`** shows the plan the optimiser *chose* with its estimates. **`EXPLAIN ANALYZE`** *runs* the query and reports the actual rows and time for each step.',
    realWorld: { title: 'a report that got slow overnight', text: 'Nobody deployed anything, but a report went from 80 ms to 40 s. A bulk import had tripled one table and the statistics were stale, so the optimiser still expected 200 rows where there were 600,000 and chose a nested loop. `EXPLAIN ANALYZE` showed estimate and reality side by side, and `ANALYZE TABLE` fixed it without touching the query.' },
    problem: 'A query takes 12 seconds. People suggest an index, a rewrite, a bigger server. How do you find out which step is slow instead of guessing?',
    sim: { sims: [
      { label: 'Life of a query',
        code: "SELECT c.name, o.total\nFROM orders o\nJOIN customers c ON c.id = o.customer_id\nWHERE o.placed_at >= '2026-01-01'\nORDER BY o.total DESC LIMIT 10;",
        panels: [P('stage', 'Stage', 'stack'), P('info', 'What it produces', 'list')],
        steps: [
          { l: [1, 2, 3, 4, 5], say: '**Parser**: checks the grammar and builds a syntax tree. A typo stops here.', set: { stage: ['!Parser'], info: ['syntax tree'] } },
          { l: [2, 3], say: '**Resolver**: do these tables and columns exist, and may this user read them?', set: { stage: ['Parser', '!Resolver'], info: ['tables ✓ columns ✓ privileges ✓'] } },
          { l: [3, 4], say: '**Optimiser**: lists possible plans and estimates a cost for each from table statistics.', set: { stage: ['Parser', 'Resolver', '!Optimiser'], info: ['A: scan orders → join: cost 98 000', 'B: scan customers first: cost 240 000', '!C: range on idx_placed → join by PK: cost 1 900'] } },
          { l: [2, 4], say: '**Executor**: runs plan C, asking the storage engine for one row at a time. Matching orders come from the index.', set: { stage: ['Parser', 'Resolver', 'Optimiser', '!Executor'], info: ['orders: 1 200 rows via idx_placed'] } },
          { l: 3, say: 'For each order it looks up the customer by primary key: 1,200 quick lookups. This is a **nested loop join**.', set: { info: ['orders: 1 200 rows via idx_placed', '!customers: 1 200 × 1 row by PK'] } },
          { l: 5, say: 'Finally it sorts and keeps the top 10. No index matched this order, so the plan shows `Using filesort`.', set: { info: ['orders: 1 200 rows', 'customers: 1 200 × 1 row', '!filesort → 10 rows'] } },
        ] },
      { label: 'Reading EXPLAIN ANALYZE',
        code: "-> Limit: 10 rows  (actual time=2210..2210 rows=10)\n  -> Sort: o.total DESC  (actual time=2210..2210 rows=10)\n    -> Nested loop join  (actual time=0.1..1890 rows=600000)\n      -> Table scan on o  (rows=200) (actual rows=600000)\n      -> PK lookup on c  (actual rows=1 loops=600000)",
        panels: [P('read', 'What you notice', 'log')],
        steps: [
          { l: [4, 5], say: 'Read from the **most indented line outwards**: those steps run first and feed their parents.', set: { read: ['start at the innermost step'] } },
          { l: 4, say: 'Compare the estimate with reality. The optimiser expected **200** rows and got **600,000**. This is the root cause: every later choice was built on a wrong number.', set: { read: ['start at the innermost step', '!estimate 200 vs actual 600 000'] } },
          { l: 5, say: '`loops=600000`: this step ran 600,000 times. The time shown is *per loop*, so multiply before you call it cheap.', set: { read: ['start at the innermost step', 'estimate 200 vs actual 600 000', '!loops × time = true cost'] } },
          { l: 3, say: 'Most of the 2.2 s builds up here. Now you know what to fix: refresh the statistics, then give the date filter an index so fewer rows reach the join.', set: { read: ['estimate 200 vs actual 600 000', 'loops × time = true cost', '!fix: ANALYZE TABLE + index on placed_at'] } },
        ] },
      { label: 'Sargable or not',
        code: "-- slow: a function hides the column\nWHERE YEAR(placed_at) = 2026\n\n-- fast: the column is left alone\nWHERE placed_at >= '2026-01-01'\n  AND placed_at <  '2027-01-01'",
        panels: [P('idx', 'Index on placed_at', 'queue'), P('t', 'Access type', 'log')],
        steps: [
          { l: 2, say: 'The index is sorted by `placed_at`, not by `YEAR(placed_at)`. The engine must compute the function for **every** row.', set: { idx: ['!2024-03', '!2025-01', '!2025-11', '!2026-02', '!2026-07'], t: ['type: ALL (full scan)'] } },
          { l: [5, 6], say: 'As a range on the raw column, the engine seeks to the start and stops at the end. Such a condition is called **sargable** (it can use an index as a search argument).', set: { idx: ['~2024-03', '~2025-01', '~2025-11', '!2026-02', '!2026-07'], t: ['~type: ALL (full scan)', '!type: range'] } },
        ] },
    ] },
    idea: [
      'SQL is **declarative**: you describe the result, not the steps. For a three-table join the optimiser considers different join orders and access paths, estimates the cost of each from statistics (row counts, distinct values, histograms) and picks the cheapest. Most "the database is being stupid" moments are really **wrong estimates**.',
      'In `EXPLAIN`, look at `type` first, from best to worst: `const`, `eq_ref`, `ref`, `range`, `index` (reads the whole index), `ALL` (reads the whole table). Then `key` for the chosen index, `rows` for the estimate and `Extra` for costly work such as `Using filesort` and `Using temporary`.',
      'Join algorithms matter. A **nested loop** is excellent when the outer side is small and the inner side has an index. A **hash join** (MySQL 8.0.18 and later, PostgreSQL) builds a hash table from the smaller side, and wins when many rows must match and no useful index exists.',
      'Work in this order. Find the worst queries by *total* time (slow query log, `performance_schema`, `pg_stat_statements`). Run `EXPLAIN ANALYZE`. Fix the biggest gap or the biggest step with sargable filters, an index or fewer columns. Measure again. Change **one thing at a time**.',
    ],
    remember: ['`EXPLAIN` = plan and estimates. `ANALYZE` = really runs it.', 'Read the plan from the inside out.', 'A big estimate/actual gap = bad statistics.', 'Keep indexed columns bare in `WHERE`.'],
    pitfalls: ['Running `EXPLAIN ANALYZE` on a heavy or modifying statement in production: it executes. In PostgreSQL wrap writes in a transaction and roll back.', 'Testing on 100 rows. The optimiser picks a different plan for tiny tables.', 'Comparing a string column with a number: the implicit cast disables the index.', 'Adding an index hint as the first resort. It stays wrong after the data changes.'],
    code: { title: 'A repeatable tuning session', lang: 'sql', src: `-- 1. find the worst offenders by TOTAL time, not single slowest run
SELECT DIGEST_TEXT, COUNT_STAR,
       ROUND(SUM_TIMER_WAIT / 1e12, 1) AS total_s,
       SUM_ROWS_EXAMINED / NULLIF(SUM_ROWS_SENT, 0) AS examined_per_row
FROM performance_schema.events_statements_summary_by_digest
ORDER BY SUM_TIMER_WAIT DESC LIMIT 5;

-- 2. see what really happens
EXPLAIN ANALYZE
SELECT id, total FROM orders
WHERE customer_id = 42 AND placed_at >= '2026-01-01'
ORDER BY placed_at DESC LIMIT 20;

-- 3. refresh statistics if estimates are far from reality
ANALYZE TABLE orders;

-- 4. index: equality column, then the range/sort column
CREATE INDEX idx_cust_date ON orders (customer_id, placed_at);

-- 5. run step 2 again and compare` },
    interview: [
      { q: 'What is the difference between EXPLAIN and EXPLAIN ANALYZE?', a: '`EXPLAIN` prints the chosen plan with estimated rows and cost, and does not run the query. `EXPLAIN ANALYZE` executes it and adds actual time, rows and loop counts, so you can see where the estimates were wrong.' },
      { q: 'How do you approach a slow query?', a: 'Reproduce it with realistic data, get the actual plan, find the step with the most time or the largest estimate error, then try the cheapest fix: sargable predicate, suitable composite index, fewer columns or rows. Verify with a second measurement.' },
      { q: 'Is a full table scan always bad?', a: 'No. For a small table, or a query that needs a large share of the rows, sequential reading is cheaper than many random index lookups. It is a problem when you scan millions of rows to return a few.' },
    ],
    quiz: { q: 'EXPLAIN ANALYZE shows an estimate of 10 rows but 900,000 actual rows. What is the best first step?', options: ['Buy a bigger server', 'Refresh the table statistics and check the plan again', 'Add FORCE INDEX', 'Remove the ORDER BY'], answer: 1, why: 'The optimiser chose its plan from a wrong estimate. Correct the information first; the plan often fixes itself.' },
  },

  {
    id: 'innodb', after: 'isolation-locking', cat: 'reliability', icon: '🏭', title: 'InnoDB Architecture',
    tagline: 'How MySQL answers from memory yet survives a power cut.',
    covers: ['InnoDB Architecture', 'Buffer pool', 'Redo & undo logs'],
    definition: '**InnoDB** is MySQL\'s default storage engine. It keeps hot 16 KB pages in a **buffer pool** in memory, makes commits durable with a sequential **redo log**, keeps old row versions in **undo logs** for rollback and MVCC, and writes changed pages to the data files later.',
    realWorld: { title: 'a power cut during a sale', text: 'The server loses power two seconds after 300 orders were confirmed. Their data pages were changed only in memory. On restart InnoDB replays the redo log, brings back all 300 orders, and uses undo to remove the transactions that never committed. No order is lost and no half-written order appears.' },
    problem: 'Writing every change straight to its place on disk is random I/O and very slow. Keeping changes only in memory is fast, but a crash would lose committed orders. How do you get both speed and safety?',
    sim: { sims: [
      { label: 'An UPDATE, inside the engine',
        code: "START TRANSACTION;\nUPDATE accounts SET balance = 400\n WHERE id = 7;       -- was 500\nCOMMIT;",
        panels: [P('buf', 'Buffer pool (RAM)', 'list'), P('undo', 'Undo log', 'list'), P('redo', 'Redo log (disk, append-only)', 'log'), P('disk', 'Data file (.ibd)', 'list')],
        steps: [
          { l: 1, say: 'The row lives on a page in the data file. Nothing is in memory yet.', set: { disk: ['page 31: id 7 = 500'] } },
          { l: [2, 3], say: 'The **page** holding the row is read into the buffer pool. Reads and writes always happen on pages in memory.', set: { buf: ['!page 31: id 7 = 500'] } },
          { l: 2, say: 'The old value is saved to **undo**. It is needed for `ROLLBACK`, and for other transactions that should still see 500.', set: { undo: ['!id 7 was 500'] } },
          { l: 2, say: 'The page is changed in memory. It now differs from disk, so it is called a **dirty page**.', set: { buf: ['!page 31: id 7 = 400 (dirty)'] } },
          { l: 4, say: '`COMMIT`: a small record of the change is appended to the **redo log** and flushed to disk. This is one sequential write. Only now is the client told "done".', set: { redo: ['!page 31: 500 → 400 · COMMIT · fsync ✓'] } },
          { l: 4, say: 'The data file still says 500, and that is fine. The redo log already guarantees the change.', set: { buf: ['page 31: id 7 = 400 (dirty)'], redo: ['page 31: 500 → 400 · COMMIT'], disk: ['~page 31: id 7 = 500 (old)'] } },
          { l: 4, say: 'Later, in the background, dirty pages are flushed in batches. This is a **checkpoint**: that part of the redo log can be reused.', set: { buf: ['page 31: id 7 = 400 (clean)'], redo: ['~page 31: reusable'], disk: ['!page 31: id 7 = 400'] } },
        ] },
      { label: 'Crash recovery',
        code: '-- T1: UPDATE … ; COMMIT;     (acknowledged)\n-- T2: UPDATE … ;            (not committed)\n-- 💥 power cut\n-- restart',
        panels: [P('redo', 'Redo log', 'log'), P('disk', 'Data file', 'list'), P('st', 'Recovery', 'stack')],
        steps: [
          { l: [1, 2], say: 'T1 committed. T2 was still running. Both changes were in memory and in the redo log, but not yet in the data file.', set: { redo: ['T1: A 500 → 400', 'T1: COMMIT', 'T2: B 90 → 10'], disk: ['A = 500', 'B = 90'] } },
          { l: 3, say: 'Power is lost. The buffer pool is gone.', set: { st: ['!memory lost'] } },
          { l: 4, say: '**Redo phase**: replay everything since the last checkpoint, committed or not, to rebuild the state at the moment of the crash.', set: { st: ['memory lost', '!redo: roll forward'], disk: ['!A = 400', '!B = 10'] } },
          { l: 4, say: '**Undo phase**: T2 has no `COMMIT` record, so its change is reversed using undo.', set: { st: ['memory lost', 'redo: roll forward', '!undo: roll back T2'], disk: ['A = 400', '!B = 90'] } },
        ] },
    ] },
    idea: [
      'The **buffer pool** is the most important setting in MySQL. If your working set fits in it, almost every read is a memory read. On a dedicated server it is commonly set to 60–75% of RAM. It uses an LRU list with a protected "young" area, so one big table scan does not push out all the useful pages.',
      'The **redo log** is write-ahead logging: record the change in the log *before* the page reaches the data file. Appending is sequential, which is far faster than updating pages scattered across the disk. Many commits can share one `fsync`, which is called *group commit*.',
      'The **undo log** has two jobs. It reverses a transaction on `ROLLBACK`, and it lets readers rebuild older versions of a row, which is how MVCC gives consistent reads without locks. A transaction left open for hours stops old versions from being purged, so undo grows and reads slow down.',
      'Two more parts complete the picture. The **doublewrite buffer** writes pages to a safe area first, so a crash in the middle of a 16 KB write cannot leave a torn page. The **binlog** belongs to the MySQL server, not InnoDB: it records changes for replication and point-in-time recovery, and is committed together with redo by an internal two-phase commit.',
    ],
    remember: ['Buffer pool = speed. Redo = durability. Undo = rollback + MVCC.', 'Commit waits for the redo log, not the data file.', 'Redo is InnoDB crash recovery; binlog is replication and restore.', 'Everything is read and written in 16 KB pages.'],
    pitfalls: ['Leaving the buffer pool at the 128 MB default on a large server.', 'Setting `innodb_flush_log_at_trx_commit = 2` or `0` without accepting that a crash may lose about a second of commits.', 'Long-running transactions that block purge.', 'Mixing up the redo log and the binlog in an interview.'],
    code: { title: 'Look inside a running server', lang: 'sql', src: `-- how often is a page NOT found in memory?
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_read%';
-- hit rate = 1 - Innodb_buffer_pool_reads / Innodb_buffer_pool_read_requests

-- durability: 1 = flush redo at every commit (safest, the default)
SELECT @@innodb_buffer_pool_size / 1024 / 1024 / 1024 AS pool_gb,
       @@innodb_flush_log_at_trx_commit AS redo_flush,
       @@sync_binlog AS binlog_sync;

-- transactions open for more than a minute (they block purge)
SELECT trx_id, trx_started, trx_rows_modified, trx_query
FROM information_schema.innodb_trx
WHERE trx_started < NOW() - INTERVAL 1 MINUTE;

SHOW ENGINE INNODB STATUS\\G   -- buffer pool, log, latest deadlock` },
    interview: [
      { q: 'If the data file is not updated at COMMIT, how is the transaction durable?', a: 'The redo record describing the change has been flushed to disk before COMMIT returns. After a crash InnoDB replays it onto the old page.' },
      { q: 'What is the difference between the redo log and the binlog?', a: 'Redo is internal to InnoDB, physical (page changes), circular and used for crash recovery. The binlog belongs to the MySQL server, is logical (rows or statements), is kept as a series of files, and is used for replication and point-in-time recovery.' },
      { q: 'InnoDB vs MyISAM?', a: 'InnoDB has transactions, row-level locks, foreign keys, crash recovery and MVCC. MyISAM has table-level locks and none of those guarantees. InnoDB is the default and the right choice for practically all application data.' },
    ],
    quiz: { q: 'What must reach disk before COMMIT returns (default settings)?', options: ['The changed data page', 'The redo log record', 'The entire buffer pool', 'The undo log only'], answer: 1, why: 'The small sequential redo write makes the commit durable. The data page is flushed later.' },
  },

  {
    id: 'replication-replicas', after: 'innodb', cat: 'reliability', icon: '🪞', title: 'Replication & Read Replicas',
    tagline: 'Copy every change to other servers, and learn to live with the delay.',
    covers: ['Replication', 'Read Replicas', 'Replication lag'],
    definition: '**Replication** continuously copies changes from a **primary** (source) database to one or more **replicas**. **Read replicas** serve `SELECT` traffic; a replica can also be promoted if the primary fails. The delay before a change is visible on a replica is **replication lag**.',
    realWorld: { title: 'the profile that would not save', text: 'A user changes their name, the page reloads, and the old name is back. They save again and complain about a bug. The write went to the primary, but the reload read from a replica 400 ms behind. Sending that user\'s reads to the primary for a few seconds after a write fixes it.' },
    problem: 'A shop handles 200 writes and 9,000 reads per second. One server cannot keep up, but the data must stay in one consistent place. Where do the 9,000 reads go, and what might they see?',
    sim: { sims: [
      { label: 'How a change travels',
        code: "-- on the primary\nUPDATE users SET name = 'Asha R' WHERE id = 7;\nCOMMIT;\n\n-- on the replica\nSELECT name FROM users WHERE id = 7;",
        panels: [P('p', 'Primary', 'list'), P('bin', 'Binlog', 'log'), P('relay', 'Replica relay log', 'log'), P('r', 'Replica', 'list')],
        steps: [
          { l: 2, say: 'Both servers start with the same data.', set: { p: ['id 7: Asha'], r: ['id 7: Asha'] } },
          { l: 3, say: 'The primary commits and records the row change in its **binlog**. The client gets "OK" now.', set: { p: ['!id 7: Asha R'], bin: ['!id 7 → Asha R'] } },
          { l: 6, say: 'A read on the replica at this moment still returns **Asha**. This is replication lag.', set: { p: ['id 7: Asha R'], r: ['!id 7: Asha (stale)'] } },
          { l: 5, say: 'The replica\'s receiver thread copies the event into its own **relay log**.', set: { bin: ['id 7 → Asha R'], relay: ['!id 7 → Asha R'], r: ['id 7: Asha'] } },
          { l: 5, say: 'Applier threads replay the event. The replica has caught up.', set: { relay: ['id 7 → Asha R'], r: ['!id 7: Asha R'] } },
        ] },
      { label: 'Async, semi-sync, failover',
        code: '-- async:      commit → reply\n-- semi-sync:  commit → 1 replica has it → reply\n-- failover:   promote a replica',
        panels: [P('p', 'Primary', 'queue'), P('r1', 'Replica 1', 'queue'), P('c', 'Client was told', 'log')],
        steps: [
          { l: 1, say: '**Asynchronous**: order #3 is acknowledged before any replica has it. Fast.', set: { p: ['#1', '#2', '!#3'], r1: ['#1', '#2'], c: ['#3 saved ✓'] } },
          { l: 3, say: 'The primary dies now, and replica 1 is promoted. **Order #3 is lost**, even though the client was told it was saved.', set: { p: ['~#1', '~#2', '~#3 💥'], r1: ['#1', '#2'], c: ['!#3 saved ✓ (but lost)'] } },
          { l: 2, say: '**Semi-synchronous**: the primary waits until at least one replica has *received* the change before replying. Each commit costs one network round trip.', set: { p: ['#1', '#2', '#3'], r1: ['#1', '#2', '!#3 received'], c: ['#3 saved ✓'] } },
          { l: 3, say: 'Now if the primary dies, replica 1 already has #3. Safety was bought with latency.', set: { p: ['~💥'], r1: ['#1', '#2', '#3'], c: ['#3 saved ✓ (and safe)'] } },
        ] },
      { label: 'Read your own writes',
        code: "await primary.query('UPDATE users …');\nsession.stickUntil = Date.now() + 5000;\n\nconst db = Date.now() < session.stickUntil\n  ? primary : replica;\nawait db.query('SELECT … FROM users …');",
        panels: [P('route', 'Router decision', 'log'), P('see', 'User sees', 'list')],
        steps: [
          { l: [1, 2], say: 'After a write, mark the session: for five seconds, this user reads from the primary.', set: { route: ['write → primary', 'sticky for 5 s'] } },
          { l: [4, 5, 6], say: 'The page reloads at once. The router picks the primary, so the user sees their own change.', set: { route: ['write → primary', 'sticky for 5 s', '!read → primary'], see: ['!Asha R'] } },
          { l: [4, 5, 6], say: 'After five seconds the replica has caught up, and reads go back to replicas. Other users used replicas all along.', set: { route: ['write → primary', '~sticky expired', '!read → replica'], see: ['Asha R'] } },
        ] },
    ] },
    idea: [
      'Replicas scale **reads**, not writes. Every replica must apply every write, so ten replicas each do all the write work. When writes are the limit you need a larger primary, fewer or batched writes, or sharding.',
      'Lag is normally milliseconds, but it grows during bulk updates, long transactions, schema changes and when a replica is overloaded. Watch it, alert on it, and take a badly lagging replica out of rotation.',
      'Decide per read how fresh it must be. A checkout balance or an "edit profile" page needs the **primary**. A product list, a search page or a report can use a replica. Common tools are *sticky sessions after a write*, or waiting for a known position with `WAIT_FOR_EXECUTED_GTID_SET`.',
      'Replication is **not a backup**. `DROP TABLE` is replicated as faithfully as any other change and reaches every replica within a second. You need backups for mistakes and replicas for availability and read load.',
    ],
    remember: ['Replicas scale reads, never writes.', 'Async = fast, may lose the last commits. Semi-sync = safer, slower.', 'Read your own writes from the primary.', 'A replica is not a backup.'],
    pitfalls: ['Sending *all* reads to replicas and getting "my change disappeared" bugs.', 'Reading from a replica and then writing a decision based on that stale value.', 'Failing over without fencing the old primary: two servers accept writes (split brain).', 'One giant `UPDATE` that keeps every replica behind for minutes. Batch it.'],
    code: { title: 'Read/write split with a freshness rule (Node.js)', lang: 'js', src: `const primary = mysql.createPool({ host: 'db-primary', ... });
const replicas = [poolFor('db-replica-1'), poolFor('db-replica-2')];
let next = 0;

function dbFor(req, { fresh = false } = {}) {
  const wroteRecently = Date.now() < (req.session.stickUntil ?? 0);
  if (fresh || wroteRecently) return primary;
  const healthy = replicas.filter((r) => r.lagSeconds < 2);  // set by a health check
  return healthy.length ? healthy[next++ % healthy.length] : primary;
}

app.post('/profile', async (req, res) => {
  await primary.execute('UPDATE users SET name = ? WHERE id = ?', [req.body.name, req.user.id]);
  req.session.stickUntil = Date.now() + 5_000;
  res.redirect('/profile');
});

app.get('/profile', async (req, res) => {
  const [rows] = await dbFor(req).execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.render('profile', rows[0]);
});

// on a replica: SHOW REPLICA STATUS\\G  ->  Seconds_Behind_Source` },
    interview: [
      { q: 'How do you handle replication lag in an application?', a: 'Classify reads by freshness. Send critical reads, and a user\'s reads just after their own write, to the primary; send the rest to replicas. Monitor lag and remove replicas that fall too far behind.' },
      { q: 'What is the difference between a standby and a read replica?', a: 'Purpose. A standby exists for failover and is often kept synchronous; in Amazon RDS Multi-AZ instance deployments it serves no reads. A read replica exists to serve reads and is normally asynchronous, though it can be promoted.' },
      { q: 'What is split brain?', a: 'After a network failure two nodes both believe they are primary and accept writes, so the data diverges. It is prevented with a quorum for elections and by fencing the old primary so it cannot accept writes.' },
    ],
    quiz: { q: 'Your database is limited by WRITE throughput. Will adding five read replicas help?', options: ['Yes, writes are split between replicas', 'No, every replica must apply every write', 'Yes, but only with semi-sync', 'Only if they are in another region'], answer: 1, why: 'Replicas repeat all the write work. They only take reads away from the primary.' },
  },

  {
    id: 'partition-shard', after: 'replication-replicas', cat: 'reliability', icon: '🧩', title: 'Partitioning vs Sharding',
    tagline: 'Split a table inside one server, or split the data across many.',
    covers: ['Partitioning', 'Sharding', 'Shard keys'], lab: 'partition',
    definition: '**Partitioning** divides one table into pieces **inside a single database server**, by range, list or hash of a column. **Sharding** spreads rows across **separate database servers**, each holding a different part of the data and handling its own reads and writes.',
    realWorld: { title: 'seven years of orders', text: 'A shop partitions `orders` by month. The dashboard reads only the current month, and deleting data older than seven years becomes `DROP PARTITION`, which takes moments instead of an overnight `DELETE`. Years later one machine cannot absorb the writes, and only then does the team shard by `customer_id`.' },
    problem: 'The `orders` table has two billion rows. Indexes no longer fit in memory, deleting old data takes all night, and writes are close to the limit of one machine. Which of these problems does splitting the table solve?',
    sim: { sims: [
      { label: 'Partition pruning',
        code: "SELECT SUM(total) FROM orders\nWHERE placed_at >= '2026-03-01'\n  AND placed_at <  '2026-04-01';\n\nALTER TABLE orders DROP PARTITION p2026_01;",
        panels: [P('parts', 'orders on ONE server', 'queue'), P('log', 'What happens', 'log')],
        steps: [
          { l: 1, say: 'One logical table, stored as one piece per month. The application still sees a single `orders`.', set: { parts: ['p2026_01 · 30M', 'p2026_02 · 28M', 'p2026_03 · 31M', 'p2026_04 · 12M'] } },
          { l: [2, 3], say: 'The filter is on the partition column, so the optimiser **prunes**: three of the four pieces are never opened.', set: { parts: ['~p2026_01 · 30M', '~p2026_02 · 28M', '!p2026_03 · 31M', '~p2026_04 · 12M'], log: ['1 of 4 partitions read'] } },
          { l: 1, say: 'If the query filters only by `customer_id`, nothing can be pruned and **all** partitions are searched. Partitioning can make such queries slower.', set: { parts: ['!p2026_01 · 30M', '!p2026_02 · 28M', '!p2026_03 · 31M', '!p2026_04 · 12M'], log: ['1 of 4 partitions read', '!no date filter → 4 of 4 read'] } },
          { l: 5, say: 'Expiring old data means dropping a piece: a quick metadata change instead of 30 million row deletes.', set: { parts: ['p2026_02 · 28M', 'p2026_03 · 31M', 'p2026_04 · 12M'], log: ['!p2026_01 dropped'] } },
        ] },
      { label: 'Sharding by customer',
        code: 'const shard = hash(order.customerId) % 3;\nawait shards[shard].insert(order);\n\n// one customer\nshards[hash(7) % 3].find({ customerId: 7 });\n// every customer\nPromise.all(shards.map((s) => s.topSellers()));',
        panels: [P('a', 'Shard 0 (server A)', 'queue'), P('b', 'Shard 1 (server B)', 'queue'), P('c', 'Shard 2 (server C)', 'queue'), P('log', 'Router', 'log')],
        steps: [
          { l: 1, say: 'Each shard is a **complete, independent database**. A router hashes the shard key to choose one.', set: { a: ['cust 3, 6, 9'], b: ['cust 1, 4, 7'], c: ['cust 2, 5, 8'] } },
          { l: 2, say: 'An order for customer 7 goes only to server B. Each server takes about a third of the writes: this is what replicas could not do.', set: { b: ['cust 1, 4, 7', '!order for 7'], log: ['write → shard 1'] } },
          { l: 5, say: 'Reading one customer\'s orders touches **one** shard. The shard key matches the query.', set: { b: ['!cust 1, 4, 7'], log: ['write → shard 1', 'read cust 7 → shard 1'] } },
          { l: 7, say: '"Best sellers overall" has no shard key, so every shard is asked and the answers are merged. This **scatter-gather** is as slow as the slowest shard.', set: { a: ['!cust 3, 6, 9'], b: ['!cust 1, 4, 7'], c: ['!cust 2, 5, 8'], log: ['write → shard 1', 'read cust 7 → shard 1', '!best sellers → all shards'] } },
        ] },
    ] },
    idea: [
      '**Partitioning is a maintenance and pruning tool.** It helps when most queries filter on the partition column and when you expire data in blocks. It does *not* add CPU, memory or write capacity, because everything is still on one machine. In MySQL every unique key, including the primary key, must contain the partition column.',
      '**Sharding is a capacity tool.** Each server handles only its part of the writes and storage. The cost is high: joins and foreign keys across shards disappear, transactions across shards need sagas or two-phase commit, unique ids must be generated differently, and every operational task happens N times.',
      'The **shard key** decides everything. It should have many distinct values, spread load evenly and appear in most queries. `customer_id` suits a shop. `country` does not (one huge shard), and `created_at` does not either (today\'s shard takes every write). A single celebrity customer can still create a *hot shard*.',
      'With `hash(key) % N`, changing N moves almost every row. Use many small **virtual shards** (for example 1,024) mapped to servers, or consistent hashing, so that adding a server moves only a small part. Tools such as Vitess and Citus handle the routing and resharding.',
      'Try the cheaper steps first: indexes, caching, read replicas, archiving old rows, a larger machine, moving one busy table to its own database. Sharding is hard to undo.',
    ],
    remember: ['Partition = one server, many pieces.', 'Shard = many servers.', 'No partition key in the query = no pruning.', 'Pick the shard key from your queries.'],
    pitfalls: ['Partitioning to speed up queries that never filter on the partition column.', 'Sharding by date: all new writes hit one shard.', 'Assuming `AUTO_INCREMENT` ids are unique across shards.', 'Sharding before trying indexes, caching and replicas.'],
    code: { title: 'Monthly partitions, and a virtual-shard router', lang: 'sql', src: `CREATE TABLE orders (
  id          BIGINT NOT NULL AUTO_INCREMENT,
  customer_id BIGINT NOT NULL,
  placed_at   DATETIME NOT NULL,
  total       DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id, placed_at),           -- must include the partition column
  KEY (customer_id, placed_at)
)
PARTITION BY RANGE COLUMNS (placed_at) (
  PARTITION p2026_01 VALUES LESS THAN ('2026-02-01'),
  PARTITION p2026_02 VALUES LESS THAN ('2026-03-01'),
  PARTITION pmax     VALUES LESS THAN (MAXVALUE)
);

EXPLAIN SELECT * FROM orders WHERE placed_at = '2026-01-15';
-- partitions: p2026_01        <- pruning works

/* router, in application code:
   const VIRTUAL = 1024;
   const slot = hash(customerId) % VIRTUAL;   // never changes
   const server = slotMap[slot];              // change the map to move data */` },
    interview: [
      { q: 'What is the difference between partitioning and sharding?', a: 'Partitioning splits a table inside one database server to make pruning and maintenance cheap; sharding splits data across servers to add write and storage capacity.' },
      { q: 'How do you choose a shard key?', a: 'High cardinality, even load, stable (it never changes for a row), and present in the most frequent queries so they reach one shard. Then check for hot keys, such as one huge tenant.' },
      { q: 'How do you add a shard without moving all the data?', a: 'Hash into a fixed large number of virtual shards and keep a map from virtual shard to server. Adding a server moves some virtual shards: copy them, catch up from the change log, then switch the map.' },
    ],
    quiz: { q: 'Writes have reached the limit of your one database server. Which option adds write capacity?', options: ['Partitioning the table by month', 'Adding read replicas', 'Sharding across servers', 'Adding a covering index'], answer: 2, why: 'Only sharding gives different servers different writes. Partitions stay on the same machine, and replicas repeat all writes.' },
  },

  {
    id: 'backup-recovery', after: 'partition-shard', cat: 'reliability', icon: '💾', title: 'Backup & Point-in-Time Recovery',
    tagline: 'A backup you have never restored is only a hope.',
    covers: ['Backup & Recovery', 'RPO & RTO'],
    definition: 'A **backup** is an independent copy of the data from which you can rebuild. **Point-in-time recovery (PITR)** restores a full backup and then replays the change log (MySQL **binlog**, PostgreSQL **WAL**) up to a chosen moment. **RPO** is how much data you may lose; **RTO** is how long recovery may take.',
    realWorld: { title: 'the DELETE without a WHERE', text: 'At 14:32 an engineer runs `DELETE FROM customers` on production, believing it is staging. Within a second the replicas have deleted them too. The team restores last night\'s backup to a new server, replays the binlog up to the position just before the statement, checks the data, and loses nothing.' },
    problem: 'You have replicas in three zones, so the data is safe. Then somebody runs a wrong `DELETE`, and all three copies obey. What do you do now?',
    sim: { sims: [
      { label: 'Point-in-time recovery',
        code: '00:00  full backup\n09:00  orders arriving\n14:31  last good transaction\n14:32  DELETE FROM customers;   -- oops\n14:40  someone notices',
        panels: [P('bk', 'Backups', 'list'), P('log', 'Binlog', 'queue'), P('new', 'New server', 'log')],
        steps: [
          { l: 1, say: 'Every night a full copy is stored elsewhere, and the binlog is shipped out continuously.', set: { bk: ['full 00:00'], log: ['00:00 →'] } },
          { l: [2, 3], say: 'All changes of the day are in the binlog.', set: { log: ['00:00 →', '09:00 orders', '14:31 last good'] } },
          { l: 4, say: 'The mistake is recorded as well. Replicas have already applied it: they cannot help.', set: { log: ['00:00 →', '09:00 orders', '14:31 last good', '!14:32 DELETE 💥'] } },
          { l: 5, say: 'Restore the full backup to a **new** server. Never overwrite the damaged one: you may still need it.', set: { bk: ['!full 00:00'], new: ['data as of 00:00'] } },
          { l: [2, 3], say: 'Replay the binlog from 00:00 and **stop just before 14:32**.', set: { bk: ['full 00:00'], log: ['!00:00 →', '!09:00 orders', '!14:31 last good', '~14:32 DELETE'], new: ['data as of 00:00', '!+ replay to 14:31:59'] } },
          { l: 5, say: 'Check the counts, then copy the lost rows back or switch the application over. Nothing before 14:32 was lost.', set: { new: ['data as of 14:31:59 ✓', 'verified ✓'] } },
        ] },
      { label: 'RPO and RTO',
        code: '-- RPO: how far back do we fall?\n-- RTO: how long are we down?',
        panels: [P('line', 'Timeline', 'queue'), P('m', 'Result', 'log')],
        steps: [
          { l: 1, say: 'Only nightly backups, and a disk dies at 18:00. You return to 00:00: **18 hours of orders lost**. That is an RPO of up to 24 hours.', set: { line: ['00:00 backup', '~18 h of data', '18:00 💥'], m: ['RPO ≈ 24 h'] } },
          { l: 1, say: 'Ship the binlog continuously, and the loss falls to seconds.', set: { line: ['00:00 backup', 'binlog …', '18:00 💥'], m: ['~RPO ≈ 24 h', '!RPO ≈ seconds'] } },
          { l: 2, say: 'Now RTO: copy 2 TB, start the server, replay 18 hours of changes. If that takes 5 hours, your RTO is 5 hours, whatever the document says.', set: { line: ['copy 2 TB', 'start', 'replay 18 h', '!online'], m: ['RPO ≈ seconds', '!RTO ≈ 5 h'] } },
        ] },
    ] },
    idea: [
      'Two families. A **logical** backup (`mysqldump`, `pg_dump`) writes SQL or rows: portable between versions, able to restore one table, but slow to restore because every index is rebuilt. A **physical** backup (Percona XtraBackup, `pg_basebackup`, disk snapshots) copies the files: much faster for large data, but tied to the engine and version.',
      '**Full, incremental, differential.** A full backup is everything. An incremental backup holds the changes since the *last backup of any kind*: small to store, but a restore needs the whole chain. A differential backup holds changes since the *last full one*: larger, but a restore needs only two pieces.',
      'Follow **3-2-1**: three copies, on two kinds of storage, one of them in another place. Today, add one **immutable** copy (for example S3 Object Lock) in a separate account, so that ransomware or a stolen admin key cannot delete it.',
      'The backup must be **consistent**. `mysqldump --single-transaction` reads one MVCC snapshot without blocking writes. Copying the data files of a running server gives you a corrupt copy.',
      'Restore on a schedule, automatically, into a scratch server, then run a few checks and record the time it took. That measured time is your real RTO.',
    ],
    remember: ['Replicas protect from hardware failure, backups from mistakes.', 'PITR = full backup + change log up to a moment.', 'RPO = data lost. RTO = time down.', 'Test restores regularly.'],
    pitfalls: ['Never testing a restore.', 'Keeping backups in the same account or on the same disk as the database.', 'Not alerting when a backup job fails, or produces a 0-byte file.', 'Forgetting to encrypt backups: they contain all your customer data.'],
    code: { title: 'Take a backup, then recover to a point in time', lang: 'bash', src: `# nightly logical backup: one consistent snapshot, no write blocking
mysqldump --single-transaction --source-data=2 \\
  --routines --triggers shop | gzip > shop-$(date +%F).sql.gz

# ---- recovery, on a NEW server ----
gunzip < shop-2026-05-01.sql.gz | mysql shop

# find the exact position of the bad statement
mysqlbinlog --base64-output=DECODE-ROWS -v \\
  --start-datetime="2026-05-01 14:30:00" binlog.000042 | less

# replay from the backup position up to just before it
mysqlbinlog --start-position=157 --stop-position=88213 \\
  binlog.000042 | mysql shop

# verify before you switch traffic
mysql shop -e "SELECT COUNT(*) FROM customers; SELECT MAX(placed_at) FROM orders;"` },
    interview: [
      { q: 'We have replicas. Why do we need backups?', a: 'Replicas copy mistakes too: a bad `DELETE`, a buggy migration or ransomware reaches them within seconds. Only a separate copy from *before* the event can bring the data back.' },
      { q: 'Explain RPO and RTO with an example.', a: 'RPO is the maximum acceptable data loss, measured in time. RTO is the maximum acceptable downtime. Hourly backups with a 30-minute restore give an RPO of one hour and an RTO of 30 minutes. A smaller number costs more.' },
      { q: 'Logical or physical backup for a 3 TB database?', a: 'Physical (snapshot or XtraBackup) plus continuous binlog archiving, because reloading 3 TB of SQL could take days. Keep occasional logical dumps of key tables for portability and single-table restores.' },
    ],
    quiz: { q: 'A wrong UPDATE ran at 10:15. You have a 02:00 full backup and all binlogs. What is the best recovery?', options: ['Promote a replica', 'Restore the 02:00 backup and stop there', 'Restore the 02:00 backup to a new server, then replay binlogs until just before 10:15', 'Run the UPDATE again in reverse'], answer: 2, why: 'That is point-in-time recovery: it keeps the good changes from 02:00 to 10:15. The replica already has the damage.' },
  },

  {
    id: 'unique-constraints', after: 'dml-ddl', cat: 'basics', icon: '☝️', title: 'Unique Constraints & Upserts',
    tagline: 'Checking first is not enough. Only the database can promise "no duplicates".',
    covers: ['Unique Constraints', 'Upsert', 'Composite Unique Keys'],
    definition: 'A **unique constraint** guarantees that no two rows have the same value in a column, or the same *combination* of values in several columns. The database enforces it with a **unique index**, inside the write itself, so it holds even when many requests arrive at the same moment.',
    realWorld: { title: 'one coupon per customer', text: 'A shopper double-taps "Apply coupon" on a slow connection. Two requests reach two servers in the same millisecond. Both check, both find no earlier use, and both give the discount. `UNIQUE (coupon_id, customer_id)` makes the second insert fail, whatever the application code does.' },
    problem: 'The code says *"if the email does not exist, insert it"*. It passes every test, and in production there are 212 duplicate accounts. Between the check and the insert, somebody else inserted.',
    sim: { sims: [
      { label: 'Check, then insert (broken)',
        code: "-- request A and request B run at the same time\nSELECT id FROM users WHERE email = 'asha@x.com';\n-- no rows? then insert\nINSERT INTO users (email) VALUES ('asha@x.com');",
        panels: [P('a', 'Request A', 'log'), P('b', 'Request B', 'log'), P('t', 'users', 'list')],
        steps: [
          { l: 2, say: 'Request A looks for the email and finds nothing.', set: { a: ['!SELECT → 0 rows'], b: [], t: [] } },
          { l: 2, say: 'Before A inserts, request B asks the same question and gets the same answer. Both answers are correct *at that moment*.', set: { a: ['SELECT → 0 rows'], b: ['!SELECT → 0 rows'] } },
          { l: 4, say: 'A inserts its row.', set: { a: ['SELECT → 0 rows', '!INSERT ok'], t: ['#1 asha@x.com'] } },
          { l: 4, say: 'B acts on an answer that is now out of date and inserts as well. This is a **race condition**: *check-then-act* is not one operation.', set: { b: ['SELECT → 0 rows', '!INSERT ok'], t: ['#1 asha@x.com', '!#2 asha@x.com (duplicate)'] } },
        ] },
      { label: 'With a unique constraint',
        code: "ALTER TABLE users ADD CONSTRAINT uq_email UNIQUE (email);\n\nINSERT INTO users (email) VALUES ('asha@x.com');\n-- ERROR 1062: Duplicate entry 'asha@x.com' for key 'uq_email'",
        panels: [P('a', 'Request A', 'log'), P('b', 'Request B', 'log'), P('t', 'Unique index on email', 'list')],
        steps: [
          { l: 1, say: 'The constraint creates a unique index. If duplicates already exist, this statement fails, so clean them up first.', set: { a: [], b: [], t: ['(empty)'] } },
          { l: 3, say: 'A inserts. The new index entry is locked until A commits.', set: { a: ['!INSERT ok'], t: ['!asha@x.com 🔒 A'] } },
          { l: 3, say: 'B inserts the same value. It finds A\'s entry, not yet committed, and **waits**. B cannot know yet whether A will commit.', set: { b: ['!INSERT … waiting'] } },
          { l: 3, say: 'A commits, so the value is definitely taken.', set: { a: ['INSERT ok', '!COMMIT'], t: ['asha@x.com'] } },
          { l: 4, say: 'B receives error **1062**. The application turns it into "this email is already registered". (If A had rolled back, B\'s insert would have succeeded.)', set: { b: ['INSERT … waiting', '!ERROR 1062 duplicate'] } },
        ] },
      { label: 'Upsert',
        code: 'CREATE TABLE cart_items (\n  cart_id INT, product_id INT, qty INT NOT NULL,\n  UNIQUE KEY uq_line (cart_id, product_id)\n);\nINSERT INTO cart_items VALUES (7, 42, 1) AS new\nON DUPLICATE KEY UPDATE qty = cart_items.qty + new.qty;',
        panels: [P('t', 'cart_items', 'list'), P('log', 'What happened', 'log')],
        steps: [
          { l: 3, say: 'The **combination** is unique. Cart 7 may have many products, and product 42 may be in many carts, but the pair appears only once.', set: { t: ['(7, 13) qty 2', '(8, 42) qty 1'], log: [] } },
          { l: 5, say: 'First click on "Add to cart": the pair (7, 42) is new, so a row is inserted.', set: { t: ['(7, 13) qty 2', '(8, 42) qty 1', '!(7, 42) qty 1'], log: ['inserted'] } },
          { l: [5, 6], say: 'Second click: the pair exists, so the same statement **updates** the row. There is no error, no separate SELECT, and no lost click.', set: { t: ['(7, 13) qty 2', '(8, 42) qty 1', '!(7, 42) qty 2'], log: ['inserted', '!updated'] } },
        ] },
    ] },
    idea: [
      'A check in the application is only a **friendly message**; the constraint is the **guarantee**. Keep both: the check gives a nice form error in the normal case, and the caught duplicate-key error handles the race.',
      '**Composite unique keys** describe business rules precisely: one review per customer and product `(customer_id, product_id)`, one seat per show `(show_id, seat_no)`, one slug per shop `(shop_id, slug)`. In multi-tenant apps the tenant id nearly always belongs in the key. The order matters too, because the same index can speed up searches on its leading columns.',
      '**NULLs are a surprise.** SQL treats NULLs as not equal, so MySQL and PostgreSQL allow many rows with `NULL` in a unique column. PostgreSQL 15+ offers `UNIQUE NULLS NOT DISTINCT` to change this.',
      '**What counts as equal depends on the collation.** With MySQL\'s default, `Asha@x.com` and `asha@x.com` are duplicates; in PostgreSQL they are not, so use an index on `lower(email)`.',
      '**Soft deletes break simple unique keys:** a deleted user still blocks the email. PostgreSQL solves it with a *partial* index (`WHERE deleted_at IS NULL`). In MySQL, use a functional index or a generated column that becomes `NULL` for deleted rows.',
      'The same tool gives you **idempotency**. Store the payment provider\'s event id in a unique column, and a webhook delivered twice is processed once.',
    ],
    remember: ['Check-then-insert is a race; a constraint is not.', 'Composite unique = the combination is unique.', 'Many NULLs are allowed by default.', 'Catch the duplicate error, or use an upsert.'],
    pitfalls: ['`INSERT IGNORE` hides *other* errors too, such as truncated values. Prefer an explicit upsert.', '`REPLACE INTO` deletes the old row and inserts a new one: the id changes and cascades fire.', 'Adding a unique constraint to a large table with existing duplicates fails after a long wait. Find them first with `GROUP BY … HAVING COUNT(*) > 1`.'],
    code: { title: 'Clean up, constrain, handle the error', lang: 'sql', src: `-- 1. find existing duplicates
SELECT email, COUNT(*) AS n, MIN(id) AS keep_id
FROM users GROUP BY email HAVING COUNT(*) > 1;

-- 2. keep the oldest row (move its orders first!)
DELETE u FROM users u
JOIN users k ON k.email = u.email AND k.id < u.id;

-- 3. add the guarantee
ALTER TABLE users ADD CONSTRAINT uq_email UNIQUE (email);

-- MySQL: unique only among users that are not deleted
ALTER TABLE users ADD UNIQUE INDEX uq_live_email
  ((CASE WHEN deleted_at IS NULL THEN email END));

-- PostgreSQL: the same rule, and an upsert
CREATE UNIQUE INDEX uq_live_email ON users (lower(email)) WHERE deleted_at IS NULL;
INSERT INTO cart_items (cart_id, product_id, qty) VALUES (7, 42, 1)
ON CONFLICT (cart_id, product_id) DO UPDATE SET qty = cart_items.qty + EXCLUDED.qty;

-- in Node.js (mysql2)
--   try { await db.execute('INSERT INTO users (email) VALUES (?)', [email]); }
--   catch (e) { if (e.code === 'ER_DUP_ENTRY') throw new Conflict('Email already registered'); throw e; }` },
    interview: [
      { q: 'What is the difference between a primary key and a unique constraint?', a: 'A table has one primary key; it identifies the row and cannot be NULL. A table can have many unique constraints, and they usually allow NULLs. In InnoDB the primary key also decides the physical order of the rows, while a unique key is a secondary index.' },
      { q: 'Your code checks whether an email exists before inserting. Why are there still duplicates?', a: 'The check and the insert are two steps, and concurrent requests can pass the check together. A unique constraint makes the test part of the insert. A normal transaction does not solve it at the common isolation levels.' },
      { q: 'How do you make a webhook handler idempotent?', a: 'Insert the event id into a table with a unique constraint in the same transaction as the work. If the insert fails as a duplicate, the event was already handled, so return success.' },
      { q: 'How do you combine soft deletes with a unique email?', a: 'Make it unique only among live rows: a partial unique index in PostgreSQL, or a functional index that gives NULL for deleted rows in MySQL.' },
    ],
    quiz: { q: 'A table has `UNIQUE (coupon_id, customer_id)`. Which insert is rejected?', options: ['The same coupon for another customer', 'Another coupon for the same customer', 'The same coupon for the same customer a second time', 'All of them'], answer: 2, why: 'Only the combination must be unique. Each value alone may repeat as often as you like.' },
  },

  {
    id: 'sql-performance', after: 'query-execution', cat: 'speed', icon: '🏎️', title: 'SQL Performance Optimization: a Method',
    tagline: 'Measure, find the one query that matters, fix it, and measure again.',
    covers: ['Performance Optimization', 'Slow Query Log', 'Sargable Conditions', 'N+1 Queries'],
    definition: '**SQL performance optimization** is a loop: **measure** which queries use the most total time, **explain** why the worst one is slow, **change one thing** (the query, an index, the schema or the settings) and **measure again**. Total time is *time per call × number of calls*, so the slowest query is often not the most expensive one.',
    realWorld: { title: 'the 4 ms query that used half the server', text: 'A team spent a week on a report that took 9 seconds and ran twice a day: 18 seconds in total. Meanwhile a 4 ms query in the page header ran 3 million times a day: more than 3 hours of database time. Caching that one query halved the CPU load.' },
    problem: '"The site is slow." The database is at 95% CPU and there are 600 different queries. Adding indexes by guesswork makes writes slower and may not help at all. Where do you begin?',
    sim: { sims: [
      { label: '1. Find the real culprit',
        code: 'SELECT DIGEST_TEXT, COUNT_STAR AS calls,\n       AVG_TIMER_WAIT/1e9  AS avg_ms,\n       SUM_TIMER_WAIT/1e12 AS total_s\nFROM performance_schema.events_statements_summary_by_digest\nORDER BY SUM_TIMER_WAIT DESC\nLIMIT 5;',
        panels: [P('q', 'Queries of one day', 'list'), P('log', 'What we learn', 'log')],
        steps: [
          { l: 1, say: 'The database already counts every query *shape* (digest), with the values removed.', set: { q: ['report: 9 000 ms × 2', 'header: 4 ms × 3 000 000', 'search: 700 ms × 20 000'], log: [] } },
          { l: 2, say: 'Sorted by **average** time, the report looks like the problem. This is where most people start, wrongly.', set: { q: ['!report: 9 000 ms × 2', 'search: 700 ms × 20 000', 'header: 4 ms × 3 000 000'], log: ['by average: report'] } },
          { l: [3, 5], say: 'Sorted by **total** time, the order changes. Search uses 14,000 s, the header 12,000 s, and the report 18 s.', set: { q: ['!search: 14 000 s', '!header: 12 000 s', '~report: 18 s'], log: ['by average: report', '!by total: search, header'] } },
          { l: 6, say: 'Two queries do most of the work. Fix them, and leave the other 598 alone.', set: { log: ['by average: report', 'by total: search, header', '!fix two, ignore the rest'] } },
        ] },
      { label: '2. Make the index usable',
        code: "-- index on orders(created_at)\nSELECT id, total FROM orders\nWHERE DATE(created_at) = '2026-05-01';      -- slow\n\nSELECT id, total FROM orders\nWHERE created_at >= '2026-05-01'\n  AND created_at <  '2026-05-02';            -- fast",
        panels: [P('idx', 'Index (sorted by created_at)', 'queue'), P('log', 'EXPLAIN', 'log')],
        steps: [
          { l: 1, say: 'The index is sorted by `created_at`, so neighbouring times are neighbours in the index.', set: { idx: ['04-29', '04-30', '05-01', '05-01', '05-02'], log: [] } },
          { l: 3, say: 'A **function around the column** hides that order. The database must calculate `DATE(…)` for every entry: it reads all 8 million.', set: { idx: ['!04-29', '!04-30', '!05-01', '!05-01', '!05-02'], log: ['type: ALL, rows: 8 000 000'] } },
          { l: [6, 7], say: 'With the column alone on one side, it goes directly to the first match and reads until the range ends. Such a condition is called **sargable**.', set: { idx: ['~04-29', '~04-30', '!05-01', '!05-01', '~05-02'], log: ['type: ALL, rows: 8 000 000', '!type: range, rows: 21 400'] } },
          { l: 3, say: 'The same trap: `LIKE \'%shoe\'`, `price * 1.18 > 500`, or comparing a text column with a number.', set: { log: ['type: ALL, rows: 8 000 000', 'type: range, rows: 21 400', '!keep the column bare'] } },
        ] },
      { label: '3. Ask less often (N+1)',
        code: 'const orders = await q("SELECT * FROM orders LIMIT 50");\nfor (const o of orders)\n  o.items = await q("SELECT * FROM items WHERE order_id = ?", [o.id]);\n\n// instead: two queries, always\nconst ids = orders.map((o) => o.id);\nconst items = await q("SELECT order_id, sku, qty FROM items WHERE order_id IN (?)", [ids]);',
        panels: [P('net', 'Trips to the database', 'queue'), P('log', 'Time (2 ms per trip)', 'log')],
        steps: [
          { l: 1, say: 'One query fetches 50 orders.', set: { net: ['orders'], log: ['2 ms'] } },
          { l: [2, 3], say: 'Then **one query per order**. Each takes only 2 ms, so it never appears in the slow query log.', set: { net: ['orders', '!items #1', '!items #2', '!items #3', '!… #50'], log: ['2 ms', '!+ 100 ms'] } },
          { l: [6, 7], say: 'Collect the ids and fetch all items at once. The number of queries no longer depends on the number of rows.', set: { net: ['orders', '!items for all 50'], log: ['~2 ms', '~+ 100 ms', '!4 ms in total'] } },
        ] },
    ] },
    idea: [
      '**Step 1: measure.** Use the slow query log, `performance_schema` or `sys.statement_analysis` in MySQL, or `pg_stat_statements` in PostgreSQL. Sort by *total* time. Also compare *rows examined* with *rows sent*: reading 1,000,000 rows to return 20 is the clearest sign of a missing index.',
      '**Step 2: explain.** Run `EXPLAIN ANALYZE` with realistic values on production-sized data. A table with 100 rows is always fast, so a plan from your laptop proves nothing.',
      '**Step 3: try the cheap fixes first,** in this order: return fewer columns and rows; make conditions sargable; add or extend one composite index (*equality columns first, then range or sort*); remove N+1; replace deep `OFFSET` with keyset pagination.',
      '**Step 4: ask whether the work is necessary.** Cache answers that rarely change, calculate totals in advance in a summary table, move reports to a replica, and load long lists in pages.',
      '**Step 5: only then the server.** The InnoDB buffer pool should hold your busy data (often 60–75% of memory on a dedicated machine). More hardware moves the limit; it does not repair a full table scan that grows every day.',
      '**Every index has a price:** each insert must update it, and it takes memory. Remove unused ones, which `sys.schema_unused_indexes` lists. In MySQL 8 you can make an index *invisible* first and see whether anything becomes slower.',
    ],
    remember: ['Sort by total time, not by average.', 'Rows examined ÷ rows sent should be small.', 'Keep the indexed column bare.', 'Change one thing, then measure again.'],
    pitfalls: ['Adding one index per column. MySQL mostly uses one index per table in a query, so one good composite index beats three single ones.', 'Testing with a warm cache or with tiny data.', 'Outdated statistics: after a large import, run `ANALYZE TABLE`.', 'Long transactions, which make everything slower without appearing as slow queries.'],
    code: { title: 'From symptom to fix', lang: 'sql', src: `-- 1. turn on the log for anything over 200 ms
SET PERSIST slow_query_log = ON;
SET PERSIST long_query_time = 0.2;

-- 2. which statements read far too much?
SELECT query, exec_count, total_latency, rows_examined_avg, rows_sent_avg
FROM sys.statement_analysis ORDER BY rows_examined_avg DESC LIMIT 10;

-- 3. the worst one: reads 1.2 million rows, returns 20
EXPLAIN ANALYZE
SELECT id, total FROM orders
WHERE customer_id = 7 AND status = 'paid'
ORDER BY created_at DESC LIMIT 20;

-- 4. equality columns first, then the sort column
ALTER TABLE orders
  ADD INDEX idx_cust_status_date (customer_id, status, created_at DESC),
  ALGORITHM = INPLACE, LOCK = NONE;        -- writes continue meanwhile

-- 5. run step 3 again: 20 rows read, no sort step

-- 6. tidy up: hide the old index for a week, then drop it
ALTER TABLE orders ALTER INDEX idx_customer INVISIBLE;` },
    interview: [
      { q: 'A query is slow in production. Walk me through what you do.', a: 'Confirm it with numbers: how long, how often, since when. Run `EXPLAIN ANALYZE` with the real parameters and compare rows examined with rows returned. Fix the query or add the right composite index, check the plan again, deploy with an online index build, and watch the metric afterwards.' },
      { q: 'What does sargable mean?', a: 'The condition can use an index to seek, because the column stands alone. `created_at >= \'2026-05-01\'` is sargable, `YEAR(created_at) = 2026` is not. If you must use an expression, create a functional index on it.' },
      { q: 'The query uses an index and is still slow. Why?', a: 'The index may match too many rows, need a lookup in the table for each of them, or not support the sort. Extend it to cover the query, or put the more useful columns first. Also check for lock waits: the query may be waiting and not working.' },
      { q: 'How do you find N+1 problems?', a: 'Count queries per request in your logs or tracing tool. A number that grows with the length of the list is N+1. Fix it with a join, an `IN` list or your ORM\'s eager loading.' },
    ],
    quiz: { q: 'Which query should you optimise first?', options: ['8 seconds, 3 times a day', '5 milliseconds, 4 million times a day', '2 seconds, 100 times a day', 'The one with the most joins'], answer: 1, why: '5 ms × 4,000,000 is 20,000 seconds of work a day. The others add up to 24 and 200 seconds.' },
  },
];
