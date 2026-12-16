export const EXTRA1 = [
  {
    id: 'race-conditions', n: 41, cat: 'database', icon: '🏁', title: 'Race conditions',
    tagline: 'When two requests touch the same data at the same time, the result depends on who wins the race.',
    problem: "20 concert tickets are left. 6 people click “Buy” in the same millisecond. Your code reads the stock, checks it’s above zero, and writes stock − 1. Everyone sees “5 left”, everyone writes “4” — six sales, one decrement. You just sold tickets you don’t have.",
    idea: [
      "A **race condition** happens when correctness depends on the *timing* of concurrent operations. The classic shape is **read → decide → write** (also called *check-then-act* or a lost update): between your read and your write, someone else changes the data, and your decision is based on a lie.",
      "It never shows up with one user on your laptop and always shows up under load. Adding more servers makes it *more* likely, because requests now truly run in parallel. Unit tests rarely catch it — you need concurrency in the test.",
      "The fix is to make the check and the change **one indivisible step**: an atomic conditional `UPDATE … WHERE stock > 0`, a row lock (`SELECT … FOR UPDATE`), a version check (optimistic locking, lesson 45), a unique constraint, or a single-threaded owner such as a queue or Redis `DECR`. Application-level `if` statements and in-memory mutexes don’t protect you once you have two servers.",
    ],
    steps: [
      { t: 'Two requests read', d: 'Both see stock = 5.' },
      { t: 'Both decide', d: 'Each thinks “5 > 0, I can sell”.' },
      { t: 'Both write', d: 'Each writes 4 — one decrement is lost.' },
      { t: 'Make it atomic', d: 'Let the database check and change in one statement.' },
    ],
    tryIt: ['Start the sale with “Read, then write” and 6 buyers: watch oversold orders climb.', 'Reset and switch to Atomic UPDATE: oversold stays 0.', 'Try 1 buyer per wave with the naive mode — the bug hides! Then raise the concurrency.', 'Row lock gives the same safety; the cost is waiting.'],
    terms: [{ t: 'Lost update', d: 'A write overwritten by another based on stale data.' }, { t: 'Check-then-act', d: 'Testing a condition then acting on it, non-atomically.' }, { t: 'Atomic operation', d: 'Appears to happen all at once; nothing can interleave.' }],
    use: ['Think “race” for any counter, balance, stock, seat, or “claim this job” logic.', 'Use conditional/atomic updates before reaching for heavy locks.', 'Add a concurrency test: fire 50 parallel requests and assert the invariant.'],
    watch: ['In-process locks don’t work across multiple servers.', 'Retrying a failed request can create the race all by itself.', '“It works on my machine” is the signature of a race.'],
    code: { title: 'Atomic stock decrement (SQL + Node.js)', lang: 'js', src: `// ❌ racy: read, decide in app, write
const { stock } = await db.one('SELECT stock FROM items WHERE id = $1', [id]);
if (stock > 0) await db.none('UPDATE items SET stock = $1 WHERE id = $2', [stock - 1, id]);

// ✅ atomic: check and change in ONE statement
const res = await db.result(
  'UPDATE items SET stock = stock - 1 WHERE id = $1 AND stock > 0', [id]);
if (res.rowCount === 0) throw new SoldOutError();` },
    real: 'Ticketing sites, airline seats and flash sales all rely on conditional updates or row locks. Famous incidents (double-spend in payment systems, duplicate bank withdrawals) are race conditions.',
    quiz: { q: 'Two servers both run “read stock, if > 0 then write stock − 1”. What is the most reliable fix?', options: ['Add a mutex inside each server', 'Add more servers', 'A single atomic UPDATE … WHERE stock > 0', 'Read the stock twice'], answer: 2, why: 'A mutex only protects one process. The database can check and decrement in one atomic statement, so no request can slip in between.' },
  },
  {
    id: 'deadlocks', n: 42, cat: 'database', icon: '🔒', title: 'Deadlocks',
    tagline: 'Two transactions each hold something the other needs — and both wait forever.',
    problem: "A transfer from A to B locks row A then row B. At the same instant, a transfer from B to A locks row B then row A. Each now waits for the lock the other holds. Nothing moves, connections pile up, and the site slows to a crawl.",
    idea: [
      "A **deadlock** is a cycle of waiting: T1 waits for T2, and T2 waits for T1. Four conditions must all hold — mutual exclusion, hold-and-wait, no preemption, and circular wait. Break any one and deadlock is impossible.",
      "Databases detect cycles in the **wait-for graph** and abort one transaction (the *victim*) so the other can proceed; others rely on a **lock wait timeout**. Either way the loser gets an error, so your code must **retry** the transaction.",
      "Prevention beats cure: **always acquire locks in a consistent global order** (e.g. lowest account id first), keep transactions **short**, don’t talk to the network while holding locks, and touch rows in the same order everywhere (including bulk updates and `ORDER BY` in `SELECT … FOR UPDATE`).",
    ],
    steps: [
      { t: 'T1 locks A', d: 'It now owns row A.' },
      { t: 'T2 locks B', d: 'It owns row B.' },
      { t: 'Each asks for the other’s row', d: 'Both block — a cycle.' },
      { t: 'Detect & abort', d: 'The DB kills a victim; the app retries it.' },
    ],
    tryIt: ['Run with “T2 locks B then A” and detection on: T2 is aborted and retried.', 'Turn detection off: both freeze until the timeout fires.', 'Switch to “Same order”: no deadlock at all.', 'Lengthen the timeout and watch the stall time grow.'],
    terms: [{ t: 'Wait-for graph', d: 'Edges from a waiting transaction to the holder; a cycle means deadlock.' }, { t: 'Victim', d: 'The transaction chosen to be rolled back.' }, { t: 'Lock ordering', d: 'A fixed order for acquiring locks that prevents cycles.' }],
    use: ['Sort ids before locking multiple rows.', 'Wrap transactions in retry-on-deadlock logic.', 'Log deadlock graphs (`pg_stat`, `SHOW ENGINE INNODB STATUS`) to find the culprit queries.'],
    watch: ['Missing indexes make updates lock far more rows than intended.', 'Long transactions widen the window for conflicts.', 'Retrying without backoff can recreate the same deadlock.'],
    code: { title: 'Lock in a consistent order + retry (Node.js)', lang: 'js', src: `async function transfer(from, to, amt) {
  const [a, b] = [from, to].sort();          // 👈 global order: lowest id first
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.tx(async (t) => {
        await t.none('SELECT 1 FROM accounts WHERE id IN ($1,$2) ORDER BY id FOR UPDATE', [a, b]);
        await t.none('UPDATE accounts SET bal = bal - $1 WHERE id = $2', [amt, from]);
        await t.none('UPDATE accounts SET bal = bal + $1 WHERE id = $2', [amt, to]);
      });
    } catch (e) {
      if (e.code !== '40P01') throw e;       // 40P01 = deadlock_detected (Postgres)
      await sleep(20 * 2 ** attempt);
    }
  }
}` },
    real: 'Postgres reports “deadlock detected” (40P01), MySQL InnoDB error 1213. Payment and inventory systems routinely sort keys before locking.',
    quiz: { q: 'Which change most directly prevents the A↔B transfer deadlock?', options: ['Bigger database server', 'Lock rows in a fixed order, e.g. lowest id first', 'Lower the isolation level to Read Uncommitted', 'Use more indexes on every column'], answer: 1, why: 'If every transaction locks rows in the same order, a circular wait can never form.' },
  },
  {
    id: 'acid', n: 43, cat: 'database', icon: '🧪', title: 'Transactions & ACID',
    tagline: 'Group several changes into one unit that either fully happens or never happened.',
    problem: "Moving $200 from A to B is two writes: debit A, credit B. The server crashes between them. A has lost $200 and B never got it — money has vanished and nothing in your logs explains it.",
    idea: [
      "A **transaction** wraps multiple statements into a single logical operation. ACID is the contract it gives you: **Atomicity** — all or nothing, via an undo log; **Consistency** — constraints and invariants hold before and after; **Isolation** — concurrent transactions don’t see each other’s half-done work (next lesson); **Durability** — once committed, it survives crashes, via a **write-ahead log (WAL)** flushed to disk.",
      "On `COMMIT` the database writes a commit record to the WAL and `fsync`s it, *then* tells you it succeeded. After a crash, recovery **redoes** committed work from the log and **undoes** anything uncommitted. That’s why disabling `fsync` makes writes fast and data loss possible.",
      "Keep transactions **short** and focused: they hold locks and snapshots. Don’t call external APIs inside one. And remember transactions are per-database — spanning several services needs sagas or two-phase commit (lesson 59).",
    ],
    steps: [
      { t: 'BEGIN', d: 'Open a transaction; changes are tentative.' },
      { t: 'Apply changes', d: 'Each statement logs undo + redo information.' },
      { t: 'COMMIT', d: 'WAL record fsynced; changes become permanent.' },
      { t: 'Crash recovery', d: 'Redo committed work, undo the unfinished.' },
    ],
    tryIt: ['Keep “transaction” on, inject a crash “After debit”: recovery rolls back, total stays $600.', 'Untick the transaction: the same crash destroys $200.', 'Inject “After commit” with WAL off: acknowledged data is lost.', 'Raise the amount above $500 with CHECK on/off to see Consistency.'],
    terms: [{ t: 'Atomicity', d: 'All-or-nothing.' }, { t: 'WAL', d: 'Append-only log written before data pages; basis of durability and recovery.' }, { t: 'Rollback', d: 'Undo every change since BEGIN.' }],
    use: ['Any multi-row or multi-table change that must stay consistent.', 'Money, inventory, ledgers, state machines.', 'Use constraints (CHECK, FK) so the database enforces invariants.'],
    watch: ['Autocommit means every statement is its own transaction.', 'Never hold a transaction open while waiting on a user or a remote API.', 'Many NoSQL stores offer atomicity only per document/key.'],
    code: { title: 'A transfer in one transaction (Node.js + pg)', lang: 'js', src: `const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET bal = bal - $1 WHERE id = $2', [amt, from]);
  await client.query('UPDATE accounts SET bal = bal + $1 WHERE id = $2', [amt, to]);
  await client.query('COMMIT');
} catch (e) {
  await client.query('ROLLBACK');   // undo the debit if anything failed
  throw e;
} finally { client.release(); }` },
    real: 'Postgres, MySQL/InnoDB, SQL Server and Oracle are ACID by default. DynamoDB offers transactions across up to 100 items; MongoDB supports multi-document transactions since 4.0.',
    quiz: { q: 'The database crashes after the debit but before COMMIT. What does a transaction guarantee on recovery?', options: ['The debit stays and the credit is retried', 'The debit is rolled back as if nothing happened', 'The database stays offline', 'Both rows are deleted'], answer: 1, why: 'Atomicity: uncommitted work is undone during crash recovery, so the transfer never half-happens.' },
  },
  {
    id: 'isolation-levels', n: 44, cat: 'database', icon: '🧱', title: 'Isolation levels',
    tagline: 'How much of other transactions’ in-flight work are you allowed to see?',
    problem: "Your report reads the same balance twice in one transaction and gets two different numbers. Another job reads an order that was later rolled back. Two on-call doctors each leave the rota “because someone else is on call” — leaving nobody.",
    idea: [
      "Perfect isolation (every transaction behaves as if it ran alone) is expensive, so SQL defines four levels that trade correctness for concurrency. They are defined by the **anomalies** they allow: **dirty read** (seeing uncommitted data), **non-repeatable read** (a row changes between two reads), **phantom read** (new rows appear in a repeated query) and **write skew** (two transactions each read overlapping data and write disjoint rows, breaking a rule).",
      "**Read Uncommitted** allows everything. **Read Committed** (Postgres default) stops dirty reads. **Repeatable Read** (MySQL default) gives a stable snapshot — in Postgres/MySQL this also hides phantoms. **Serializable** prevents all anomalies, usually by detecting conflicts and aborting one transaction with a *serialization failure* you must retry.",
      "Databases implement this with **locks** (2PL) or **MVCC** (multi-version concurrency control: readers see a snapshot and don’t block writers). Choose the weakest level that protects your invariants — and use `SELECT … FOR UPDATE` or Serializable for the tricky read-then-write rules.",
    ],
    steps: [
      { t: 'Pick an anomaly', d: 'Dirty, non-repeatable, phantom or write skew.' },
      { t: 'Interleave', d: 'Two transactions run steps in a specific order.' },
      { t: 'Level decides', d: 'The isolation level controls what T1’s reads return.' },
      { t: 'Retry on failure', d: 'Serializable may abort one — just retry it.' },
    ],
    tryIt: ['Choose “Non-repeat” with RC: T1’s second read changes. Switch to RR: it stays stable.', 'Pick “Dirty” at RU, then RC.', 'Choose “Write skew”: only SER stops it.', 'Read the matrix: each step down the table removes one anomaly.'],
    terms: [{ t: 'MVCC', d: 'Keeping multiple row versions so readers don’t block writers.' }, { t: 'Snapshot', d: 'A frozen view of committed data as of a moment.' }, { t: 'Serialization failure', d: 'Error telling you to retry the transaction.' }],
    use: ['Read Committed for most OLTP work.', 'Repeatable Read / Serializable for reports, balances and rule enforcement across rows.', 'Retry loops around any Serializable transaction.'],
    watch: ['Defaults differ per database and ORM.', 'Stronger isolation = more aborts and lock waits.', 'Phantom behaviour at Repeatable Read varies by engine.'],
    code: { title: 'Choosing a level per transaction (Postgres)', lang: 'sql', src: `BEGIN ISOLATION LEVEL SERIALIZABLE;
  SELECT count(*) FROM doctors WHERE on_call;          -- rule: at least 1
  UPDATE doctors SET on_call = false WHERE name = 'alice';
COMMIT;   -- may fail with SQLSTATE 40001 → retry the whole transaction

-- Or lock exactly what you depend on:
SELECT * FROM doctors WHERE on_call FOR UPDATE;` },
    real: 'Postgres defaults to Read Committed; MySQL InnoDB to Repeatable Read; SQL Server to Read Committed (with optional snapshot). CockroachDB and Spanner are Serializable by default.',
    quiz: { q: 'T1 reads a balance twice in one transaction and gets different values because T2 committed in between. Which anomaly is it?', options: ['Dirty read', 'Non-repeatable read', 'Phantom read', 'Deadlock'], answer: 1, why: 'The same row read twice returned different committed values — a non-repeatable read, prevented by Repeatable Read or higher.' },
  },
  {
    id: 'locking', n: 45, cat: 'database', icon: '🔐', title: 'Optimistic vs pessimistic locking',
    tagline: 'Assume conflicts are rare and detect them — or assume they’re common and prevent them.',
    problem: "Two support agents open the same customer record and both edit it. Agent B saves last and silently erases Agent A’s changes. Meanwhile a hot inventory row is updated 500 times a second and your retries are burning CPU.",
    idea: [
      "**Pessimistic locking** takes a lock before touching the data (`SELECT … FOR UPDATE`). Others wait. It guarantees no conflicts but serialises access, risks deadlocks, and holds a connection while locked.",
      "**Optimistic locking** takes no lock. Each row carries a **version** (or `updated_at`). You read the version, do your work, then write with `UPDATE … WHERE id = ? AND version = ?`. If zero rows changed, someone beat you: re-read and retry (or tell the user). It scales beautifully when conflicts are rare and works across long-lived “think time” (web forms).",
      "Rule of thumb: **low contention → optimistic**; **high contention on hot rows → pessimistic** (or redesign: shard the counter, use an atomic increment, or a queue). Optimistic under heavy contention wastes work and can starve; pessimistic under light contention wastes locks.",
    ],
    steps: [
      { t: 'Read with version', d: 'row = {…, version: 7}.' },
      { t: 'Work', d: 'User edits, or code computes.' },
      { t: 'Conditional write', d: 'UPDATE … WHERE version = 7, set version = 8.' },
      { t: 'Check rows affected', d: '0 → conflict → retry. 1 → success.' },
    ],
    tryIt: ['At 0% contention optimistic has ~1 attempt per success.', 'Raise contention to 80%: conflicts and wasted attempts explode.', 'Switch to pessimistic at the same load: latency rises but no wasted work.', 'Lengthen “work between read & write” and watch optimistic conflicts grow.'],
    terms: [{ t: 'Version column', d: 'Counter bumped on each update; the conflict detector.' }, { t: 'SELECT … FOR UPDATE', d: 'Locks the selected rows until commit.' }, { t: 'ETag / If-Match', d: 'HTTP’s optimistic locking for APIs.' }],
    use: ['Optimistic: web forms, document edits, low-conflict records.', 'Pessimistic: hot counters, seat/inventory claims, short critical sections.', 'Expose 409 Conflict / 412 Precondition Failed to API clients.'],
    watch: ['Always check the affected-row count.', 'Cap retries and add jitter.', 'Never hold pessimistic locks across user think-time.'],
    code: { title: 'Optimistic update with a version column', lang: 'js', src: `const res = await db.result(
  \`UPDATE profiles SET bio = $1, version = version + 1
    WHERE id = $2 AND version = $3\`, [bio, id, expectedVersion]);

if (res.rowCount === 0) {
  // someone else changed it first
  throw new HttpError(409, 'Profile was modified — reload and try again');
}` },
    real: 'JPA/Hibernate @Version, Rails lock_version, DynamoDB conditional writes, HTTP If-Match/ETag and Git’s push rejection are all optimistic locking.',
    quiz: { q: 'A single product row is updated by hundreds of requests per second. Which approach fits best?', options: ['Optimistic locking with unlimited retries', 'Pessimistic lock or an atomic increment', 'Remove the version column', 'Cache it for a day'], answer: 1, why: 'Under heavy contention optimistic attempts mostly fail and waste work; serialising with a lock (or one atomic statement) is more efficient.' },
  },
  {
    id: 'n-plus-one', n: 46, cat: 'database', icon: '🐌', title: 'N+1 queries',
    tagline: 'One query to list things, then one more for every thing in the list.',
    problem: "Your feed page was fast in development with 5 posts. In production it shows 50 posts and takes 700 ms — the logs show 51 database queries for one page view. At 1,000 users per minute that’s 51,000 queries per minute.",
    idea: [
      "The **N+1 problem**: you run 1 query to fetch N parent rows, then loop and run 1 query *per row* to fetch a related record (`post.author`). ORMs hide this behind innocent-looking property access — **lazy loading**.",
      "Each query is individually fast, but you pay **network round trips**, connection-pool time and database CPU N times. Latency grows linearly with page size, and the load multiplies with traffic.",
      "Fixes: **eager load** with a `JOIN` (one query, wider rows), **batch** the lookups with `WHERE id IN (…)` (two queries — what GraphQL’s DataLoader does), or denormalise/cache. Detect it by logging query counts per request, using `django-debug-toolbar`/`bullet`, APM traces (lesson 28) or `pg_stat_statements`.",
    ],
    steps: [
      { t: 'Fetch the list', d: 'SELECT * FROM posts LIMIT N.' },
      { t: 'Loop', d: 'For each post, touch post.author.' },
      { t: 'N lazy queries', d: 'SELECT * FROM users WHERE id = ? ×N.' },
      { t: 'Fix', d: 'JOIN or batch the ids into one query.' },
    ],
    tryIt: ['Load the page with “N+1” and 30 posts: 31 queries.', 'Switch to JOIN: 1 query. Batch IN: 2 queries.', 'Raise the round-trip to 20 ms and compare bars.', 'Set posts to 100 and see the gap widen.'],
    terms: [{ t: 'Lazy loading', d: 'Fetch related data only when accessed — easy to abuse.' }, { t: 'Eager loading', d: 'Fetch related data up front.' }, { t: 'DataLoader', d: 'Batches and caches per-request lookups.' }],
    use: ['Any list view that shows related data.', 'GraphQL resolvers — batch them.', 'Add query-count assertions in tests.'],
    watch: ['JOINing several one-to-many relations multiplies rows.', 'Eager loading *everything* is its own problem.', 'Pagination plus joins needs care.'],
    code: { title: 'Fixing N+1 (Prisma / SQL)', lang: 'js', src: `// ❌ N+1
const posts = await prisma.post.findMany({ take: 50 });
for (const p of posts) p.author = await prisma.user.findUnique({ where: { id: p.authorId } });

// ✅ one query with a JOIN
const posts2 = await prisma.post.findMany({ take: 50, include: { author: true } });

// ✅ or batch manually: 2 queries
const users = await prisma.user.findMany({ where: { id: { in: posts.map(p => p.authorId) } } });` },
    real: 'Rails ships `includes`/`preload`, Django `select_related`/`prefetch_related`, Hibernate `JOIN FETCH`. N+1s are among the most common causes of slow pages.',
    quiz: { q: 'A page lists 40 orders and shows each customer’s name via lazy loading. Roughly how many queries run?', options: ['1', '2', '41', '80'], answer: 2, why: '1 query for the orders plus one per order for the customer = 1 + 40 = 41.' },
  },
  {
    id: 'query-optimization', n: 47, cat: 'database', icon: '🔬', title: 'Query optimisation & EXPLAIN ANALYZE',
    tagline: 'Stop guessing why a query is slow — ask the database what it actually did.',
    problem: "A query that took 2 ms with 10,000 users now takes 9 seconds with 100 million. Someone adds an index — nothing changes. Someone else rewrites the SQL — it gets slower. Without looking at the execution plan everyone is guessing.",
    idea: [
      "The database **planner** turns SQL into an execution plan: scan types (**Seq Scan**, **Index Scan**, **Index Only Scan**), join algorithms (nested loop, hash, merge) and orderings. `EXPLAIN` shows the *estimated* plan; **`EXPLAIN ANALYZE`** actually runs it and reports real rows, loops and timings.",
      "What to look for: **Seq Scans on big tables**, a huge *Rows Removed by Filter*, estimates far from actual rows (stale statistics — run `ANALYZE`), sorts spilling to disk, and nested loops over large sets.",
      "Typical fixes: add the right **index** (composite, partial, covering); write **sargable** predicates — don’t wrap the indexed column in a function (`LOWER(email)`), avoid leading wildcards (`LIKE '%x'`) and implicit casts; select only needed columns; add `LIMIT`; paginate by key not offset; and measure again.",
    ],
    steps: [
      { t: 'Capture the slow query', d: 'From logs, APM or pg_stat_statements.' },
      { t: 'EXPLAIN ANALYZE', d: 'Read the plan: scan type, rows, time.' },
      { t: 'Change one thing', d: 'Index, rewrite, or refresh statistics.' },
      { t: 'Re-measure', d: 'Confirm with real numbers.' },
    ],
    tryIt: ['Start with LOWER() and an index: still a Seq Scan — the function hides the index.', 'Tick the expression index and watch it flip to Index Scan.', 'Switch to LIKE ‘%x’: no B-tree can help.', 'Untick SELECT * with an exact lookup for an Index Only Scan, then scale to 100M rows.'],
    terms: [{ t: 'Sargable', d: '“Search-ARGument-able”: a predicate an index can use.' }, { t: 'Covering index', d: 'Contains every column the query needs.' }, { t: 'Statistics', d: 'Row-count estimates the planner relies on.' }],
    use: ['Before adding any index, read the plan.', 'Turn on slow-query logging (e.g. > 100 ms).', 'Re-run ANALYZE after bulk loads.'],
    watch: ['EXPLAIN ANALYZE really executes — wrap writes in a transaction you roll back.', 'Small tables legitimately use Seq Scans.', 'Indexes slow writes and cost memory.'],
    code: { title: 'Reading a plan (Postgres)', lang: 'sql', src: `EXPLAIN (ANALYZE, BUFFERS)
SELECT email FROM users WHERE lower(email) = 'ann@x.io';
--  Seq Scan on users  (actual time=412.1..412.1 rows=1 loops=1)
--    Filter: (lower(email) = 'ann@x.io')
--    Rows Removed by Filter: 999999
--  Execution Time: 412.3 ms

CREATE INDEX CONCURRENTLY users_lower_email_idx ON users (lower(email));
--  Index Only Scan using users_lower_email_idx … Execution Time: 0.05 ms` },
    real: 'Postgres, MySQL 8 (`EXPLAIN ANALYZE`), SQL Server (execution plans) and Oracle all expose plans. Tools like pgMustard and explain.depesz.com visualise them.',
    quiz: { q: 'WHERE LOWER(email) = ? is a Seq Scan even though email is indexed. What’s the best fix?', options: ['Add more RAM', 'Create an index on LOWER(email), or store emails lower-cased', 'Use SELECT *', 'Remove the WHERE clause'], answer: 1, why: 'The function hides the plain index. An expression index (or normalised data) makes the predicate sargable.' },
  },
  {
    id: 'constraints', n: 48, cat: 'database', icon: '🧷', title: 'Foreign key & unique constraints',
    tagline: 'Let the database refuse invalid data — your last, race-proof line of defence.',
    problem: "A bug deletes a user but not their orders, leaving 1,300 orphan orders that crash the invoice report. Separately, two sign-ups with the same email race through your “check if exists” code — now password reset emails the wrong person.",
    idea: [
      "A **foreign key** says `orders.user_id` must reference an existing `users.id`. It blocks orphan rows and decides what happens on delete: **RESTRICT** (refuse), **CASCADE** (delete dependants too — powerful, dangerous), **SET NULL** or **SET DEFAULT**.",
      "A **unique constraint** (backed by a unique index) guarantees no two rows share a value. It is the only *race-proof* way to enforce uniqueness: an application-level “SELECT then INSERT” has a race window (lesson 41) while the constraint is checked atomically inside the database. Catch the violation and turn it into a friendly “already taken”.",
      "Other constraints — `NOT NULL`, `CHECK (price >= 0)`, composite uniques, partial uniques (`UNIQUE … WHERE deleted_at IS NULL`) — make illegal states unrepresentable. Costs: small write overhead and the need to index the FK column (databases don’t always do it for you), plus awkwardness in sharded systems where FKs can’t span shards.",
    ],
    steps: [
      { t: 'Declare', d: 'REFERENCES users(id) ON DELETE RESTRICT; UNIQUE (email).' },
      { t: 'Insert / update', d: 'The DB checks the rule inside the statement.' },
      { t: 'Violation', d: 'Statement fails with a specific error code.' },
      { t: 'Handle', d: 'Map the error to a clear user message or a retry.' },
    ],
    tryIt: ['With FK on, try “Order for user 99”: rejected. Untick FK: an orphan appears.', 'Choose ON DELETE CASCADE then delete user 1: orders vanish too.', 'SET NULL keeps orders but loses ownership.', 'Sign up ann@x.io again with UNIQUE on/off.'],
    terms: [{ t: 'Referential integrity', d: 'Every reference points at something that exists.' }, { t: 'ON DELETE', d: 'Policy for children when the parent is removed.' }, { t: 'Partial unique index', d: 'Uniqueness only over rows matching a condition.' }],
    use: ['Always for core relational data (orders → users).', 'UNIQUE for emails, usernames, idempotency keys, external ids.', 'Add CHECK constraints for simple business rules.'],
    watch: ['CASCADE can delete far more than you expect.', 'Index FK columns to avoid slow deletes and lock contention.', 'Bulk imports may need constraints deferred.'],
    code: { title: 'Constraints in SQL', lang: 'sql', src: `CREATE TABLE users  (id bigserial PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE orders (
  id       bigserial PRIMARY KEY,
  user_id  bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  total    numeric NOT NULL CHECK (total >= 0)
);
CREATE INDEX ON orders (user_id);            -- FK columns need their own index

-- in app code, handle the violation:
-- catch (e) { if (e.code === '23505') return res.status(409).send('Email already registered'); }` },
    real: 'Stripe’s idempotency keys, GitHub’s unique usernames and virtually every bank ledger rely on database constraints rather than application checks alone.',
    quiz: { q: 'Why is a UNIQUE constraint better than “SELECT to check, then INSERT”?', options: ['It’s shorter code', 'The check is atomic, so concurrent requests can’t both slip through', 'It makes queries faster', 'It avoids indexes'], answer: 1, why: 'Two requests can both pass the SELECT before either inserts. The constraint is enforced atomically by the database.' },
  },
  {
    id: 'migrations', n: 49, cat: 'database', icon: '🚚', title: 'Database migrations & zero-downtime changes',
    tagline: 'Change the schema of a live system without taking it down.',
    problem: "You rename a column and deploy. For the next four minutes, half your servers still run the old code and crash on every request — while the ALTER on a 200M-row table locks writes. The rollback needs another migration. Customers notice.",
    idea: [
      "A **migration** is a versioned, repeatable script that evolves the schema (Flyway, Liquibase, Rails/Django/Prisma migrations). They run in CI/CD, are stored in git and are applied in order, so every environment converges on the same schema.",
      "During a rolling deploy **old and new code run at the same time**, against the **same** database — so every schema change must be compatible with both. The safe recipe is **expand → migrate → contract**: *expand* (add the new column/table, nullable), *dual-write* from new code, *backfill* old rows in small batches, *switch reads* to the new column, then *contract* (drop the old one) in a later release.",
      "Also beware **locks**: some `ALTER`s rewrite the whole table or take an exclusive lock. Use online techniques — `ADD COLUMN` nullable, `CREATE INDEX CONCURRENTLY`, `NOT VALID` constraints validated later, tools like gh-ost / pt-online-schema-change — and set a `lock_timeout` so a blocked migration fails fast instead of stalling the site.",
    ],
    steps: [
      { t: 'Expand', d: 'Add the new structure; old code ignores it.' },
      { t: 'Dual-write', d: 'New code writes both old and new.' },
      { t: 'Backfill', d: 'Copy history in small batches.' },
      { t: 'Switch & contract', d: 'Read the new one, then drop the old.' },
    ],
    tryIt: ['Run “One big ALTER” with Rename: errors until v2 is everywhere.', 'Switch to “Change type” and 500M rows: a long write lock.', 'Run “Expand / contract”: every step shows 0% errors.', 'Note rollback is possible at every expand/contract step.'],
    terms: [{ t: 'Expand/contract', d: 'Add, migrate, remove — never break the running code.' }, { t: 'Backfill', d: 'Populate new columns for existing rows.' }, { t: 'lock_timeout', d: 'Abort a DDL that can’t get its lock quickly.' }],
    use: ['Every schema change on a live service.', 'Renames, type changes, splitting tables, adding NOT NULL.', 'Keep migrations small and reversible.'],
    watch: ['Never edit a migration that already ran in production.', 'Large backfills should be throttled batches, not one UPDATE.', 'Test migrations against production-sized data.'],
    code: { title: 'Safe column rename, step by step (Postgres)', lang: 'sql', src: `-- release 1 (expand)
ALTER TABLE users ADD COLUMN full_name text;           -- nullable: instant
-- app v2 now writes BOTH name and full_name

-- backfill in batches (repeat until 0 rows)
UPDATE users SET full_name = name
 WHERE id IN (SELECT id FROM users WHERE full_name IS NULL LIMIT 5000);

-- release 2: app reads full_name
-- release 3 (contract)
SET lock_timeout = '3s';
ALTER TABLE users DROP COLUMN name;` },
    real: 'GitHub uses gh-ost for online MySQL migrations; Stripe documents multi-step online migrations; Shopify and Facebook built tooling around the same expand/contract idea.',
    quiz: { q: 'Why not rename a column in one step during a rolling deploy?', options: ['SQL forbids renames', 'Old and new app versions run together, so one of them will reference a missing column', 'It uses too much disk', 'Migrations can’t run in production'], answer: 1, why: 'For a while both code versions hit the same schema; a breaking change fails one of them. Expand/contract keeps both working.' },
  },
];
