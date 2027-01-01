/* Interview Prep 01–07 · Database fundamentals */
export const DB = [
  {
    id: 'acid', n: 1, cat: 'db', icon: '🏦', title: 'Transactions & ACID',
    tagline: 'All of it happens, or none of it does, and once it is done it stays done.',
    asked: ['What is a transaction, and why do we need one?', 'Explain ACID with a real example.', 'A server crashes halfway through a money transfer. What happens to the money?'],
    short: 'A transaction groups several database operations so they behave like **one** operation. **Atomicity**: all or nothing. **Consistency**: the rules you declared (constraints) still hold afterwards. **Isolation**: transactions running at the same time do not trip over each other. **Durability**: once the database says “committed”, the change survives a crash.',
    idea: [
      "Moving ₹100 from Alice to Bob takes two writes: subtract from Alice, add to Bob. Between those two writes the data is **wrong**: ₹100 has vanished. If the server loses power at that instant, and nothing groups the writes, the money is gone for good. A transaction tells the database: *treat these as one unit*.",
      "**Atomicity** is about failure. If any step fails, or the connection drops before `COMMIT`, the database undoes everything since `BEGIN` (a **rollback**). You never see half a transfer. It does *not* mean the work is instant.",
      "**Consistency** is about rules. If you declared `CHECK (balance >= 0)` or a foreign key, no committed transaction may break it. This is a partnership: the database enforces the rules you *declare*; rules that exist only in your head (or only in your app code) are your job.",
      "**Isolation** is about concurrency. Two transactions running together should give a sensible result, ideally as if they ran one after the other. Full isolation costs speed, so databases offer *levels*. That is the next lesson, and the most common follow-up.",
      "**Durability** is about crashes after success. Before replying “committed”, the database appends the change to a **write-ahead log (WAL)** and flushes that log to disk. The actual tables can be updated later. After a crash it replays the log. Appending to one log is much faster than updating data pages scattered all over the disk, which is why nearly every database works this way.",
    ],
    terms: [
      { t: 'Commit', d: 'Make all changes of the transaction permanent and visible to others.' },
      { t: 'Rollback', d: 'Undo every change made since `BEGIN`.' },
      { t: 'WAL', d: 'Write-ahead log: record the change safely first, update the tables afterwards.' },
      { t: 'Constraint', d: 'A rule the database enforces: `NOT NULL`, `UNIQUE`, `CHECK`, foreign keys.' },
    ],
    example: {
      title: 'Transfer ₹100: Alice has 500, Bob has 200 (total 700)',
      table: {
        head: ['What happens', 'Without a transaction', 'With a transaction'],
        rows: [
          ['Everything works', 'Alice 400, Bob 300', 'Alice 400, Bob 300'],
          ['Crash after the first write', 'Alice 400, Bob 200: **₹100 lost**', 'Alice 500, Bob 200: rolled back'],
          ['Alice only has 50', 'Needs careful app code', '`CHECK` fails, everything is rolled back'],
          ['Crash just after `COMMIT`', 'No promise covering both writes', 'Recovered from the WAL: Alice 400, Bob 300'],
        ],
      },
      outro: 'The total is the **invariant**. In every row of the last column it is still 700.',
    },
    tryIt: ['Turn the transaction **off**, choose “Crash after debit” and run. Where did ₹100 go?', 'Turn the transaction **on** and run the same crash.', 'Set the amount to 600 and remove the CHECK rule. Which letter of ACID did you just lose?', 'Crash right after COMMIT with the WAL flush off. Which letter is that?'],
    code: { title: 'A safe transfer (PostgreSQL + node-postgres)', lang: 'js', src: `async function transfer(pool, from, to, amount) {
  const db = await pool.connect();          // one connection for the whole transaction
  try {
    await db.query('BEGIN');
    const debit = await db.query(
      \`UPDATE accounts SET balance = balance - $1
        WHERE id = $2 AND balance >= $1\`, [amount, from]);
    if (debit.rowCount !== 1) throw new Error('Insufficient funds');

    await db.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');             // undo everything since BEGIN
    throw err;
  } finally {
    db.release();
  }
}` },
    strong: ['Starts with the money-transfer example, then maps each letter to it.', 'Says that consistency depends on the constraints **you** declare.', 'Explains durability through the write-ahead log, not “it is saved to disk”.', 'Mentions keeping transactions **short**: never call a payment API while holding one open.'],
    mistakes: ['Saying the C in ACID is the C in CAP. ACID consistency means *rules hold*; CAP consistency means *every node shows the latest value*.', 'Claiming “NoSQL has no transactions”. MongoDB and DynamoDB both support multi-item transactions, with limits.', 'Running `BEGIN` and `COMMIT` on different pooled connections, so they are not the same transaction.'],
    follow: [
      { q: 'What if the transfer spans two different databases?', a: 'One database’s transaction cannot cover both. Options are **two-phase commit** (a coordinator asks everyone to prepare, then commit; simple to reason about, but it blocks if the coordinator dies) or a **saga** (a chain of local transactions, each with a compensating action such as a refund). Most microservice systems choose sagas; see Scaling Playbook lesson 32.' },
      { q: 'The client times out. Did the commit happen?', a: 'You cannot know: the commit may have succeeded with only the reply lost. So make the operation safe to retry. Send an **idempotency key**, store it in the same transaction, and on a retry return the original result.' },
      { q: 'Why not just wrap everything in one big transaction?', a: 'Long transactions hold locks (others wait), keep old row versions alive (the database bloats), and make rollbacks expensive. Keep only the writes that must succeed together.' },
    ],
    quiz: { q: 'The database replied “COMMIT OK”, then lost power a millisecond later. After restart the change is there. Which property is that?', options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], answer: 3, why: 'Durability: a committed change survives crashes, because it was flushed to the write-ahead log before the reply was sent.' },
  },
  {
    id: 'isolation', n: 2, cat: 'db', icon: '🔬', title: 'Isolation levels',
    tagline: 'How much of other people’s unfinished work are you allowed to see?',
    asked: ['What are the four isolation levels?', 'What is a dirty read? A phantom read?', 'Which isolation level does PostgreSQL / MySQL use by default?'],
    short: 'Isolation levels trade safety for concurrency. **Read uncommitted** can show uncommitted data (dirty reads). **Read committed** shows only committed data, but the same query may return different values later. **Repeatable read** keeps rows you already read stable. **Serializable** behaves as if transactions ran one at a time. PostgreSQL defaults to read committed, MySQL InnoDB to repeatable read.',
    idea: [
      "If every transaction ran alone, there would be no anomalies and also no throughput. Running them together is fast but lets strange things happen. The SQL standard names three of those strange things, and defines each isolation level by which ones it forbids.",
      "A **dirty read** sees data another transaction has written but *not committed*. If that transaction rolls back, you acted on something that never existed. Example: a report counts a payment that is cancelled a second later.",
      "A **non-repeatable read** happens when you read the *same row* twice in one transaction and get two different values, because someone committed an update in between. Example: you check the price (₹500), then charge the customer and the price is now ₹650.",
      "A **phantom read** is about *sets of rows*. You run the same `WHERE` twice and new rows appear. Example: you count 9 bookings for a class with 10 places, and by the time you insert yours there are already 10.",
      "**Write skew** is the clever one and a favourite senior question. Two doctors are on call, and the rule is “at least one must stay”. Both check at the same moment, both see two on call, both sign off. Each transaction is fine alone, they touch *different* rows, and together they break the rule. Snapshot-based repeatable read does **not** stop this; serializable does.",
      "The standard only sets *minimums*, and real databases differ. PostgreSQL treats read uncommitted as read committed, and its repeatable read also blocks phantoms. Saying “it depends on the engine, and here is how” is what separates a memorised answer from a real one.",
    ],
    terms: [
      { t: 'Dirty read', d: 'Reading another transaction’s uncommitted change.' },
      { t: 'Non-repeatable read', d: 'The same row gives a different value the second time.' },
      { t: 'Phantom', d: 'The same filter returns extra (or missing) rows the second time.' },
      { t: 'Write skew', d: 'Two transactions read the same facts, write different rows, and jointly break a rule.' },
    ],
    example: {
      title: 'The table to be able to draw from memory (SQL standard minimums)',
      table: {
        head: ['Level', 'Dirty read', 'Non-repeatable read', 'Phantom', 'Write skew'],
        rows: [
          ['Read uncommitted', '⚠️ possible', '⚠️ possible', '⚠️ possible', '⚠️ possible'],
          ['Read committed', '✅ prevented', '⚠️ possible', '⚠️ possible', '⚠️ possible'],
          ['Repeatable read', '✅ prevented', '✅ prevented', '⚠️ possible', '⚠️ possible'],
          ['Serializable', '✅ prevented', '✅ prevented', '✅ prevented', '✅ prevented'],
        ],
      },
      outro: 'Memory trick: each step down the table fixes one more column. Write skew is not named in the standard, but it is what interviewers ask about next.',
    },
    tryIt: ['Pick “Dirty read” at read uncommitted in the SQL standard, then switch the engine to PostgreSQL. Why does it disappear?', 'Find the lowest level that stops phantoms in the standard, then in PostgreSQL.', 'Set “Write skew” with repeatable read. Both doctors leave. Which level saves the patients?'],
    code: { title: 'Serializable needs a retry loop (PostgreSQL)', lang: 'js', src: `async function signOff(pool, doctorId, attempts = 3) {
  for (let i = 1; i <= attempts; i += 1) {
    const db = await pool.connect();
    try {
      await db.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
      const { rows } = await db.query('SELECT count(*)::int AS n FROM doctors WHERE on_call');
      if (rows[0].n < 2) throw new Error('You are the last doctor on call');
      await db.query('UPDATE doctors SET on_call = false WHERE id = $1', [doctorId]);
      await db.query('COMMIT');
      return;
    } catch (err) {
      await db.query('ROLLBACK');
      // 40001 = serialization_failure: the database refused to allow an anomaly. Try again.
      if (err.code !== '40001' || i === attempts) throw err;
    } finally {
      db.release();
    }
  }
}` },
    strong: ['Describes each anomaly with a **story**, not only a definition.', 'Knows the default level of at least one real database.', 'Mentions that serializable can **abort** transactions, so the app must retry.', 'Picks a level per transaction: most work is fine on read committed, money and inventory need more.'],
    mistakes: ['Mixing up non-repeatable read (*a row changed*) and phantom (*the set of rows changed*).', 'Answering “just use serializable everywhere” without mentioning retries and lower throughput.', 'Assuming repeatable read means the same thing in every database.'],
    follow: [
      { q: 'Does read committed protect you from lost updates?', a: 'No. Two transactions can both read stock = 10, both compute 9 and both write 9. Use an atomic `UPDATE … SET stock = stock - 1`, `SELECT … FOR UPDATE`, or a version check. That is the next lesson.' },
      { q: 'How can I fix write skew without serializable?', a: 'Make the conflict visible: lock the rows you based the decision on with `SELECT … FOR UPDATE`, or keep the rule in one row both transactions must update (such as an `on_call_count`), so they collide.' },
      { q: 'How does PostgreSQL implement serializable without locking everything?', a: 'With **Serializable Snapshot Isolation**: transactions run on snapshots while the database tracks read/write dependencies. If it sees a dangerous pattern, it aborts one of them.' },
    ],
    quiz: { q: 'In one transaction you run `SELECT count(*) FROM bookings WHERE class = 7` twice and get 9, then 10. What is this called?', options: ['Dirty read', 'Phantom read', 'Lost update', 'Write skew'], answer: 1, why: 'No existing row changed its value; a **new row** started matching your filter. That is a phantom.' },
  },
  {
    id: 'locks-mvcc', n: 3, cat: 'db', icon: '🔒', title: 'Locks, optimistic locking & MVCC',
    tagline: 'Two people buy the last item. Who wins, and what does the other one see?',
    asked: ['How do you stop two users from booking the same seat?', 'Optimistic vs pessimistic locking: when would you use each?', 'What is MVCC?'],
    short: '**Pessimistic** locking assumes a conflict *will* happen: lock the row first (`SELECT … FOR UPDATE`), and others wait. **Optimistic** locking assumes it *won’t*: do the work, then save only if the row’s version is unchanged, otherwise retry. Use pessimistic when many people fight over the same row, optimistic when conflicts are rare. **MVCC** keeps several versions of a row so readers and writers do not block each other.',
    idea: [
      "The classic bug is the **lost update**. Two requests read `stock = 10`. Each computes `10 - 1 = 9`. Each writes `9`. Two items were sold, but stock dropped by only one. Nothing crashed and no error was logged. The data is simply wrong.",
      "The first thing to reach for is an **atomic update**: `UPDATE items SET stock = stock - 1 WHERE id = 7 AND stock > 0`. The database does the read and the write as one step. If it reports 0 rows updated, you are out of stock. When the rule fits in one statement, this beats every other option.",
      "**Pessimistic locking** suits rules that need several steps. `SELECT … FOR UPDATE` takes an exclusive lock on the row, and the next transaction that wants it waits until you commit. It is simple and always correct, but waiting people form a queue, and careless ordering can cause deadlocks.",
      "**Optimistic locking** takes no lock. You read the row along with a `version` number. When saving, you write `UPDATE … SET …, version = version + 1 WHERE id = 7 AND version = 3`. If someone changed it first, zero rows match, and you reload and try again or show “this was changed by someone else”. It also works when a *human* sits on an edit form for ten minutes, where holding a database lock would be a disaster.",
      "**MVCC** (multi-version concurrency control) is how PostgreSQL, MySQL InnoDB and Oracle let people read while others write. An update does not destroy the old value: it creates a new version, and each transaction sees the versions that were committed when its snapshot was taken. So **readers do not block writers and writers do not block readers**. Two *writers* on the same row still have to take turns. The price is clean-up of old versions: `VACUUM` in PostgreSQL, purge of undo logs in InnoDB.",
    ],
    terms: [
      { t: 'Lost update', d: 'Two read-modify-write cycles overlap, and one change silently disappears.' },
      { t: 'Shared lock', d: 'Many readers can hold it together; writers wait.' },
      { t: 'Exclusive lock', d: 'One holder only; everyone else who wants a lock waits.' },
      { t: 'Snapshot', d: 'The set of committed row versions that a transaction can see.' },
    ],
    example: {
      title: 'Which tool for which job?',
      table: {
        head: ['Situation', 'Choose', 'Why'],
        rows: [
          ['Decrement stock', 'Atomic `UPDATE`', 'The whole rule fits in one statement'],
          ['Concert seat, 5,000 people want it', 'Pessimistic, or `SKIP LOCKED`', 'Conflicts are certain, and retries would waste work'],
          ['Editing a wiki page', 'Optimistic (version)', 'Conflicts are rare and the edit takes minutes'],
          ['Job queue with many workers', '`FOR UPDATE SKIP LOCKED`', 'Each worker takes a different row without waiting'],
          ['Hold a seat for 10 minutes while paying', 'A **hold** row with `expires_at`', 'Never keep a database lock open while a human thinks'],
        ],
      },
    },
    tryIt: ['Run “No protection” with 5 buyers. How many items were sold, and what does the stock say?', 'Switch to optimistic and raise the buyers to 20. Watch the wasted attempts grow.', 'Compare with pessimistic at 20 buyers: no wasted work, but the last buyer waits for everyone.', 'Now try the atomic update. Why is it the best of both here?'],
    code: { title: 'Three ways to sell one item safely (SQL)', lang: 'sql', src: `-- 1. Atomic update: the best choice when one statement is enough
UPDATE items SET stock = stock - 1
 WHERE id = 7 AND stock > 0;            -- 0 rows updated = sold out

-- 2. Pessimistic: lock first, others wait
BEGIN;
SELECT stock FROM items WHERE id = 7 FOR UPDATE;
-- ...check limits, coupons, fraud rules...
UPDATE items SET stock = stock - 1 WHERE id = 7;
COMMIT;

-- 3. Optimistic: no lock, check the version when saving
SELECT stock, version FROM items WHERE id = 7;      -- say 10, version 3
UPDATE items SET stock = 9, version = version + 1
 WHERE id = 7 AND version = 3;          -- 0 rows updated = someone was faster, retry` },
    strong: ['Names the **lost update** and shows how it happens step by step.', 'Offers the atomic update before reaching for locks.', 'Chooses by **conflict rate**, and says what the losing user will see.', 'Adds a `UNIQUE` constraint (for example on `seat_id, show_id`) as the last line of defence.'],
    mistakes: ['Checking in application code (`if (stock > 0)`) and believing that is enough.', 'Using an in-memory lock when the app runs on ten servers.', 'Retrying optimistic failures forever, with no limit or random delay.'],
    follow: [
      { q: 'Why not use a Redis lock?', a: 'It can reduce contention, but a lock with an expiry can run out while its holder is paused (by garbage collection, for example), so two holders may exist. Keep the final correctness check in the database: a unique constraint, a version, or a fencing token.' },
      { q: 'If MVCC means readers never block, why do I still see slow queries during big updates?', a: 'Writers still block other writers on the same rows, schema changes take strong locks, and lots of old row versions make scans read more pages until clean-up catches up.' },
      { q: 'What does `SKIP LOCKED` do?', a: 'It makes the query ignore rows someone else has locked instead of waiting. That is ideal for job queues and “give me any free seat”, and wrong when you need one specific row.' },
    ],
    quiz: { q: 'A user opens an edit form, goes to lunch, and saves an hour later. What is the right protection?', options: ['`SELECT … FOR UPDATE` when the form opens', 'Optimistic locking with a version column', 'Serializable isolation for the whole hour', 'Nothing: the last save wins'], answer: 1, why: 'Holding a lock or transaction open for an hour would block everyone. A version check costs nothing while they eat and still detects the conflict at save time.' },
  },
  {
    id: 'sql-joins', n: 4, cat: 'db', icon: '🔗', title: 'SQL joins',
    tagline: 'Which rows survive when two tables meet?',
    asked: ['What is the difference between INNER and LEFT JOIN?', 'Find all customers who have never placed an order.', 'Why did my report double the revenue after I added a join?'],
    short: 'A join pairs rows from two tables using a condition. **INNER** keeps only pairs that match. **LEFT** keeps every row of the left table and fills the gaps with `NULL`. **RIGHT** is the mirror image. **FULL** keeps everything from both sides. **CROSS** pairs every row with every row. To find rows *without* a match, use `LEFT JOIN … WHERE right.id IS NULL` or `NOT EXISTS`.',
    idea: [
      "Picture the database taking each row of the left table, walking through the right table, and gluing together every pair where the `ON` condition is true. That mental model explains almost every join question.",
      "With **INNER JOIN**, a left row with no partner disappears. So “list customers with their orders” silently drops customers who never ordered. With **LEFT JOIN** that customer stays, and every order column shows `NULL`.",
      "One left row can match **many** right rows, and then it appears many times. This is called **fan-out**, and it causes the “my revenue doubled” bug: join orders to order items, sum `orders.total`, and an order with three items is counted three times. Aggregate *before* joining, or sum at the item level.",
      "**Where the condition goes matters.** In a LEFT JOIN, a filter on the right table inside `ON` limits what can match but still keeps the left row. The same filter in `WHERE` runs *after* the join, and since `NULL = 'paid'` is not true, it throws away the unmatched rows. Your LEFT JOIN has quietly become an INNER JOIN.",
      "`NULL` never equals anything, including another `NULL`. So an order with `customer_id = NULL` matches no customer. This is also why `NOT IN (subquery)` returns **no rows at all** if the subquery contains a single `NULL`. Prefer `NOT EXISTS`.",
    ],
    terms: [
      { t: 'Foreign key', d: 'A column that refers to another table’s primary key, such as `orders.customer_id`.' },
      { t: 'Fan-out', d: 'One row matches several, so it is repeated in the result.' },
      { t: 'Anti-join', d: '“Rows with no match”: `NOT EXISTS`, or LEFT JOIN + `IS NULL`.' },
      { t: 'Self join', d: 'A table joined to itself, for example employees to their managers.' },
    ],
    example: {
      title: 'Customers: Asha, Ben, Chen. Orders: two for Asha, one for Ben, one guest order.',
      table: {
        head: ['Join', 'Rows returned', 'Who is included'],
        rows: [
          ['INNER', '3', 'Asha twice, Ben once'],
          ['LEFT', '4', 'The same three, plus Chen with `NULL` order columns'],
          ['RIGHT', '4', 'The same three, plus the guest order with a `NULL` customer'],
          ['FULL', '5', 'The same three, plus Chen, plus the guest order'],
          ['CROSS', '12', 'Every customer with every order (3 × 4)'],
          ['LEFT … IS NULL', '1', 'Only Chen, who never ordered'],
        ],
      },
      outro: 'Check each row in the demo below. The data is the same.',
    },
    tryIt: ['Switch from INNER to LEFT and find the new row.', 'Choose “Customers with no orders” and read the SQL it generates.', 'With LEFT JOIN, move the `amount > 300` filter from ON to WHERE. Who disappears, and why?', 'Look at Asha: why does she appear twice?'],
    code: { title: 'Three joins interviewers ask for (SQL)', lang: 'sql', src: `-- Customers who never ordered
SELECT c.name
  FROM customers c
 WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Every customer with their order count, including zero
SELECT c.name, COUNT(o.id) AS orders          -- COUNT(o.id), not COUNT(*)
  FROM customers c
  LEFT JOIN orders o ON o.customer_id = c.id
 GROUP BY c.id, c.name;

-- Employees who earn more than their manager (self join)
SELECT e.name
  FROM employees e
  JOIN employees m ON m.id = e.manager_id
 WHERE e.salary > m.salary;` },
    strong: ['States how many rows to expect **before** writing the query.', 'Uses `COUNT(o.id)` with LEFT JOIN, because `COUNT(*)` would report 1 for customers with no orders.', 'Mentions an index on the foreign key (`orders.customer_id`) so the join stays fast.'],
    mistakes: ['Filtering the right table in `WHERE` and accidentally turning LEFT into INNER.', 'Adding `DISTINCT` to hide duplicates instead of fixing the fan-out.', 'Using `NOT IN` with a subquery that may contain `NULL`.'],
    follow: [
      { q: 'How does the database actually run a join?', a: 'Three main ways. **Nested loop**: for each left row, look up matches (great with few rows and an index). **Hash join**: build a hash table from the smaller side, then probe it (great for large unsorted sets). **Merge join**: walk two sorted inputs together. `EXPLAIN` shows which one was chosen.' },
      { q: 'JOIN or subquery: which is faster?', a: 'Usually the same, because modern planners rewrite many subqueries into joins. Write the clearest version, then check `EXPLAIN ANALYZE`. Use `EXISTS` when you only need to know *whether* a match exists, since it does not duplicate rows.' },
      { q: 'How do you join ten tables without it being slow?', a: 'Index the join columns, filter early, and select only needed columns. If it is still too slow and read often, precompute the result: a materialised view or a denormalised read table.' },
    ],
    quiz: { q: '`customers LEFT JOIN orders ON … WHERE orders.status = \'paid\'`. Customers without orders are…', options: ['Included, with NULL columns', 'Removed, because NULL = \'paid\' is not true', 'Included twice', 'A syntax error'], answer: 1, why: 'WHERE runs after the join. For unmatched customers `status` is NULL, the comparison is not true, and the row is filtered out. Move the condition into `ON` to keep them.' },
  },
  {
    id: 'group-window', n: 5, cat: 'db', icon: '🪟', title: 'GROUP BY & window functions',
    tagline: 'The second-highest salary question, and everything like it.',
    asked: ['Find the second-highest salary.', 'Find the top 3 earners in each department.', 'What is the difference between WHERE and HAVING?'],
    short: '**GROUP BY** squashes many rows into one row per group. A **window function** computes over a group but **keeps every row**. That is why “top N per group” needs a window: rank rows inside each department, then keep the ranks you want. `WHERE` filters rows before grouping, `HAVING` filters groups after it.',
    idea: [
      "`GROUP BY department` makes one pile per department and lets you ask questions about each pile: how many, how much, the biggest. But once the rows are in a pile you cannot see the individuals, so you get the top salary but not *who* earns it.",
      "A window function answers the same question without collapsing anything. `MAX(salary) OVER (PARTITION BY department)` writes the department’s maximum **next to every employee**. `PARTITION BY` says which rows belong together, and `ORDER BY` inside `OVER` says in what order to look at them.",
      "Three ranking functions differ only in how they treat **ties**. For salaries 90, 80, 80, 70: `ROW_NUMBER` gives 1, 2, 3, 4 (ties broken arbitrarily). `RANK` gives 1, 2, 2, 4 (it leaves a gap, like the Olympics). `DENSE_RANK` gives 1, 2, 2, 3 (no gap). “Second-highest **salary**” means the second distinct value, so `DENSE_RANK` is the safe choice. Ask the interviewer how ties should count.",
      "SQL does not run in the order you write it. The logical order is `FROM` → `WHERE` → `GROUP BY` → `HAVING` → window functions → `SELECT` → `ORDER BY` → `LIMIT`. This explains two things people trip over: you cannot use `COUNT(*)` in `WHERE`, and you cannot filter a window function in `WHERE`. Wrap the query in a CTE and filter outside.",
    ],
    terms: [
      { t: 'Aggregate', d: '`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`: many rows in, one value out.' },
      { t: 'PARTITION BY', d: 'Splits rows into groups for a window, without merging them.' },
      { t: 'CTE', d: 'A named sub-query: `WITH ranked AS (…) SELECT …`.' },
      { t: 'Running total', d: '`SUM(x) OVER (ORDER BY date)`: each row sees itself plus all rows before it.' },
    ],
    example: {
      title: 'Ranking the same four salaries three ways',
      table: {
        head: ['Name', 'Salary', 'ROW_NUMBER', 'RANK', 'DENSE_RANK'],
        rows: [['Ira', '90', '1', '1', '1'], ['Om', '80', '2', '2', '2'], ['Lea', '80', '3', '2', '2'], ['Raj', '70', '4', '**4**', '**3**']],
      },
      outro: 'Third-highest *salary* is 70. Only `DENSE_RANK = 3` finds it. `RANK = 3` returns nothing at all.',
    },
    tryIt: ['Start with GROUP BY: notice the names are gone.', 'Switch to DENSE_RANK and keep the top 2. How many people come back in Engineering?', 'Now ROW_NUMBER with the same top 2. Who was dropped unfairly?', 'Try the running total and follow how each row adds to the previous one.'],
    code: { title: 'Top 2 salaries per department, and nth highest overall (SQL)', lang: 'sql', src: `WITH ranked AS (
  SELECT name, department, salary,
         DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
    FROM employees
)
SELECT department, name, salary
  FROM ranked
 WHERE rnk <= 2
 ORDER BY department, salary DESC;

-- Second-highest salary overall (NULL if there isn't one)
SELECT MAX(salary) AS second_highest
  FROM employees
 WHERE salary < (SELECT MAX(salary) FROM employees);

-- Departments with more than 2 people: HAVING filters groups
SELECT department, COUNT(*) AS people
  FROM employees
 GROUP BY department
HAVING COUNT(*) > 2;` },
    strong: ['Asks about **ties** before writing anything.', 'Knows the logical order of execution and uses it to explain `WHERE` vs `HAVING`.', 'Handles the edge case: what if there is no second-highest salary?'],
    mistakes: ['`ORDER BY salary DESC LIMIT 1 OFFSET 1`: wrong when two people share the top salary.', 'Putting a window function directly in `WHERE`.', 'Selecting a column that is neither grouped nor aggregated (an error in most databases, a random value in some old MySQL setups).'],
    follow: [
      { q: 'How would you find the change from the previous day?', a: '`LAG(amount) OVER (ORDER BY day)` gives the previous row’s value, so `amount - LAG(amount) OVER (ORDER BY day)` is the daily change. `LEAD` looks forward instead.' },
      { q: 'How would you delete duplicate rows but keep one?', a: 'Number the copies with `ROW_NUMBER() OVER (PARTITION BY email ORDER BY id)` and delete the rows where the number is greater than 1. Then add a `UNIQUE` constraint so they cannot return.' },
      { q: 'How do you make “top N per group” fast on a huge table?', a: 'Add an index matching the window, `(department, salary DESC)`, so rows arrive already sorted. If it is queried constantly, keep a small precomputed table.' },
    ],
    quiz: { q: 'You want departments whose **average** salary is above 80. Where does the condition go?', options: ['WHERE AVG(salary) > 80', 'HAVING AVG(salary) > 80', 'ORDER BY AVG(salary) > 80', 'PARTITION BY AVG(salary)'], answer: 1, why: 'The average exists only after the rows are grouped, and `HAVING` is the filter that runs after grouping.' },
  },
  {
    id: 'normalization', n: 6, cat: 'db', icon: '🧹', title: 'Normalization & denormalization',
    tagline: 'Store each fact once. Then break the rule on purpose, where it pays.',
    asked: ['What are 1NF, 2NF and 3NF?', 'Design the tables for an online shop.', 'When would you denormalize?'],
    short: 'Normalization means **storing each fact in exactly one place**, so it can never disagree with itself. **1NF**: one value per cell. **2NF**: every column depends on the *whole* key. **3NF**: columns depend on *nothing but* the key. Denormalize deliberately, when reads are far more common than writes and you have a plan to keep the copies in step.',
    idea: [
      "Put everything in one wide table and you get three kinds of trouble. **Update anomaly**: Maya moves city and you must fix every row that mentions her; miss one and the database contradicts itself. **Insert anomaly**: you cannot add a product until somebody orders it. **Delete anomaly**: remove the last order for a product and you forget the product existed.",
      "**1NF** says each cell holds one value. `\"pen, notebook\"` in one column is not 1NF: you cannot index it, join on it or count it properly. Give each item its own row.",
      "**2NF** matters when the key has several columns. In order lines the key is `(order_id, product_id)`. Product *price* depends only on `product_id`, which is half of the key. So move it to a `products` table.",
      "**3NF** removes facts about other facts. If an order row stores `customer_id` *and* `customer_city`, the city depends on the customer, not on the order. Move it to `customers`. The old saying is a great interview line: every column must depend on **“the key, the whole key, and nothing but the key”**.",
      "**Denormalization** is adding copies back for speed: a `comment_count` on a post, or a ready-made feed. Every copy has a cost: who updates it, and what happens when that update fails? Say that out loud. And note what is *not* duplication: saving `price_at_purchase` on an order line is a **different fact** from today’s price, because history must not change when the price does.",
    ],
    terms: [
      { t: 'Primary key', d: 'The column(s) that identify a row.' },
      { t: 'Composite key', d: 'A key made of several columns, such as `(order_id, product_id)`.' },
      { t: 'Functional dependency', d: '“If I know A, I know B”: customer id → city.' },
      { t: 'Junction table', d: 'A table that connects a many-to-many relation: `order_items`.' },
    ],
    example: {
      title: 'Online shop: from one messy table to four clean ones',
      table: {
        head: ['Table', 'Columns', 'Each row is…'],
        rows: [
          ['`customers`', '`id`, `name`, `city`', 'one person'],
          ['`products`', '`id`, `name`, `price`', 'one thing we sell, at today’s price'],
          ['`orders`', '`id`, `customer_id`, `created_at`', 'one purchase'],
          ['`order_items`', '`order_id`, `product_id`, `qty`, `price_at_purchase`', 'one line of a purchase, at the price paid'],
        ],
      },
      outro: 'A good check: finish the sentence “each row is one ___”. If you need the word “and”, split the table.',
    },
    tryIt: ['On “One big table”, press “Maya moves to Pune”. How many rows must change?', 'Step to 3NF and press it again.', 'Try “Delete order 102” on the big table. What else did we lose?', 'Look at 2NF: which problem is solved and which one is still there?'],
    code: { title: 'The normalized shop (PostgreSQL)', lang: 'sql', src: `CREATE TABLE customers (
  id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  TEXT NOT NULL,
  city  TEXT NOT NULL
);
CREATE TABLE products (
  id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0)
);
CREATE TABLE orders (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE order_items (
  order_id          BIGINT NOT NULL REFERENCES orders(id),
  product_id        BIGINT NOT NULL REFERENCES products(id),
  qty               INT    NOT NULL CHECK (qty > 0),
  price_at_purchase NUMERIC(10,2) NOT NULL,     -- history, not a duplicate
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX ON orders (customer_id);` },
    strong: ['Explains the **anomalies** first; the normal forms are the cure.', 'Aims for 3NF by default, then names a specific query that justifies a copy.', 'Spots `price_at_purchase`. Interviewers often plant this trap.'],
    mistakes: ['Reciting definitions without an example.', 'Storing comma-separated ids in a column.', 'Denormalizing “for performance” before measuring or adding an index.'],
    follow: [
      { q: 'How do you keep a denormalized `like_count` correct?', a: 'Options, from strict to loose: update it in the same transaction as the like; update it from an event or a change stream (slightly late); recount every so often to repair drift. For very hot rows, batch increments so everyone is not fighting over one row.' },
      { q: 'What is BCNF?', a: 'A slightly stricter 3NF: for every dependency A → B, A must be a key. It matters only in tables with several overlapping candidate keys. Knowing it exists is usually enough.' },
      { q: 'Is a JSON column a violation of 1NF?', a: 'Strictly, yes. In practice it is fine for data you store and return as a whole, like settings or a raw webhook. If you filter or join on a field inside it, promote that field to a real column.' },
    ],
    quiz: { q: 'In `order_items(order_id, product_id, qty, product_name)` with key `(order_id, product_id)`, what is wrong?', options: ['It breaks 1NF', 'It breaks 2NF: product_name depends on only part of the key', 'Nothing', 'qty should be in products'], answer: 1, why: '`product_name` depends on `product_id` alone, which is half of the key. Move it to `products`.' },
  },
  {
    id: 'sql-vs-nosql', n: 7, cat: 'db', icon: '⚖️', title: 'SQL vs NoSQL: choosing a database',
    tagline: 'Do not start with the database. Start with the questions you will ask it.',
    asked: ['SQL or NoSQL for this system, and why?', 'What kinds of NoSQL database are there?', 'Does NoSQL scale better than SQL?'],
    short: 'Start from the **access patterns**. Choose **relational** when data is connected, rules matter and questions will change: it is the sensible default. Choose a NoSQL type when one access pattern dominates at a scale or shape that SQL handles awkwardly: **key-value** for lookups by id, **document** for self-contained records, **wide-column** for enormous write-heavy data, **graph** for many-hop relationships.',
    idea: [
      "“SQL vs NoSQL” is a slightly false choice, because NoSQL is not one thing. It is a group of databases that each gave something up (joins, flexible queries, cross-row transactions) to be excellent at one shape of work. So the useful question is *which shape is my work?*",
      "**Relational** (PostgreSQL, MySQL): tables, joins, constraints, transactions. You model the **data**, and later ask questions nobody thought of. One well-tuned server handles far more than most people expect: thousands of transactions per second is routine.",
      "**Key-value** (Redis, DynamoDB): a giant dictionary. Extremely fast if you know the key, nearly useless if you do not. **Document** (MongoDB): a JSON-like record with everything about one thing together, which suits catalogues where each product has different fields.",
      "**Wide-column** (Cassandra, ScyllaDB): rows grouped by a partition key and sorted inside it. Brilliant for “the latest 50 messages in chat X” with huge write volume. You model the **queries**, often one table per question, and accept duplicated data. **Graph** (Neo4j): relationships are first-class, so “friends of friends who like jazz” is natural. Search engines and vector databases are the other common specialists.",
      "Under the hood, many write-heavy stores use an **LSM tree**: writes go to memory and are flushed as sorted files, so writing is cheap. Relational databases mostly use **B-trees**, which update pages in place, so reading is cheap. You can play with an LSM tree in lesson 29.",
      "“NoSQL scales, SQL does not” is out of date. The honest version: many NoSQL stores make **horizontal partitioning automatic**, because they removed the features that make it hard. SQL can be sharded too (Vitess, Citus) or bought as distributed SQL (Spanner, CockroachDB), at some cost in latency and complexity.",
    ],
    terms: [
      { t: 'Access pattern', d: 'A question the app asks often: “get the last 20 orders of user X”.' },
      { t: 'Partition key', d: 'Decides which machine stores the row. Choose it badly and one machine melts.' },
      { t: 'Schema-on-read', d: 'The structure is checked by your code when reading, not by the database when writing.' },
      { t: 'Polyglot persistence', d: 'Using different databases for different jobs in one system.' },
    ],
    example: {
      title: 'One shop, several stores: each picked by its access pattern',
      table: {
        head: ['Data', 'Main question', 'Good fit'],
        rows: [
          ['Orders and payments', 'Must be exactly right, and audited', 'PostgreSQL'],
          ['Login sessions', 'Get by token, expire automatically', 'Redis'],
          ['Product catalogue', 'Show one product with its odd mix of fields', 'PostgreSQL with JSON, or MongoDB'],
          ['Product search box', 'Typos, relevance, filters', 'Elasticsearch / OpenSearch'],
          ['Click events, 200,000 per second', 'Append constantly, read by user and time', 'Cassandra'],
        ],
      },
      outro: 'In an interview, start with one relational database and add another only when you can name the access pattern that forces it. Each extra store is one more thing to run, back up and keep in sync.',
    },
    tryIt: ['Tick only “Transactions across records”. What wins?', 'Tick “Huge write volume” and “Always looked up by key”.', 'Now add “Questions will change”. Notice the conflict: that is the trade-off to say out loud.'],
    code: { title: 'The same feature, modelled two ways', lang: 'text', src: `Feature: "show the latest 50 messages in a chat"

-- Relational: model the DATA, then ask anything
messages(id, chat_id, sender_id, body, sent_at)
INDEX (chat_id, sent_at DESC)
SELECT * FROM messages WHERE chat_id = 42 ORDER BY sent_at DESC LIMIT 50;

-- Wide-column (Cassandra): model the QUERY
CREATE TABLE messages_by_chat (
  chat_id  bigint,
  bucket   text,           -- e.g. '2026-03', stops one partition growing forever
  sent_at  timeuuid,
  sender_id bigint, body text,
  PRIMARY KEY ((chat_id, bucket), sent_at)
) WITH CLUSTERING ORDER BY (sent_at DESC);

-- "All messages by one sender" is easy in the first design (add an index)
-- and needs a second table, written at the same time, in the other.` },
    strong: ['Lists the top 3 access patterns before naming a product.', 'Defaults to relational and explains what would change the decision.', 'Says what you **give up**, not only what you gain.'],
    mistakes: ['“NoSQL because we need scale”, with no numbers.', 'Choosing MongoDB because the data “is JSON”. All API data is JSON.', 'Picking five databases in a 45-minute design.'],
    follow: [
      { q: 'How do you choose a partition key?', a: 'It should spread load evenly and appear in your main query. `user_id` is often good. `country` is bad (few values, one is huge). `today’s date` is terrible for writes: everyone writes to the same partition. Add a bucket or suffix when a single key is too hot.' },
      { q: 'How would you migrate from SQL to NoSQL with no downtime?', a: 'Write to both, backfill old data, compare reads from both sides, move reads over gradually, then stop writing to the old one. Keep a way back at every step.' },
      { q: 'When is denormalizing in NoSQL dangerous?', a: 'When the copied value changes often. If a username is stored inside ten million messages, renaming becomes ten million writes. Store the id and look up the name, or accept old names in old messages.' },
    ],
    quiz: { q: 'You are building bookkeeping for a bank: related records, strict rules, auditors with unpredictable questions. What is your starting point?', options: ['Key-value store', 'Wide-column store', 'Relational database', 'Graph database'], answer: 2, why: 'Transactions, constraints and ad-hoc queries are exactly what relational databases are best at.' },
  },
];
