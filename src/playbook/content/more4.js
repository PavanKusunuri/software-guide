export const MORE4 = [
  {
    id: 'acid', n: 49, cat: 'database', icon: '🧪', title: 'ACID properties',
    tagline: 'The four promises a transaction makes about your data.',
    problem: "A transfer debits Alice, then the server crashes before crediting Bob. $30 has vanished. Or two requests overdraw an account. Or a committed order disappears after a power cut.",
    idea: [
      "A **transaction** groups several operations into one logical unit, and **ACID** describes the guarantees a good database gives it. **Atomicity:** all of it happens or none of it does — a crash mid-way rolls back the partial work. **Consistency:** a transaction moves the database from one valid state to another, never violating constraints (balance ≥ 0, foreign keys, uniqueness). **Isolation:** concurrent transactions don't see each other's half-finished work (lesson 50). **Durability:** once committed, data survives crashes and power loss (via the write-ahead log, lesson 62).",
      "Relational databases (PostgreSQL, MySQL/InnoDB, SQL Server, Oracle) provide ACID within a single node. Across services or shards you lose the free lunch — that's why 2PC (lesson 58) and sagas (lesson 32) exist. Many NoSQL systems relax some properties for scale (BASE: basically available, soft state, eventually consistent), though most now offer limited transactions.",
      "In practice: wrap related writes in `BEGIN … COMMIT`, keep transactions **short** (long ones hold locks and bloat MVCC history), let constraints enforce invariants, and handle serialization failures by retrying.",
    ],
    steps: [
      { t: 'BEGIN', d: 'Start a transaction; changes are provisional.' },
      { t: 'Do the work', d: 'Debit, credit, insert rows — checked against constraints.' },
      { t: 'COMMIT or ROLLBACK', d: 'Make everything permanent, or undo everything.' },
      { t: 'Recover after a crash', d: 'The log restores committed work and discards unfinished work.' },
    ],
    tryIt: ['Transfer $30 with “Use a transaction” on and a crash mid-way: nothing is lost.', 'Turn the transaction off and repeat: money disappears.', 'Transfer $150 (more than Alice has): the consistency rule rejects it.', 'Watch the “Total money” invariant.'],
    terms: [{ t: 'Atomicity', d: 'All-or-nothing execution.' }, { t: 'Durability', d: 'Committed data survives crashes.' }, { t: 'Constraint', d: 'A rule the database enforces (CHECK, FK, UNIQUE).' }],
    use: ['Money movement, inventory, bookings.', 'Any multi-row invariant that must never break.', 'Order + line items + stock updates.'],
    watch: ['Long transactions block others and bloat storage.', 'ACID stops at the database boundary: API calls aren’t rolled back.', 'Isolation level changes what “isolated” really means.'],
    code: { title: 'SQL: atomic transfer with a constraint', lang: 'sql', src: `ALTER TABLE accounts ADD CONSTRAINT non_negative CHECK (balance >= 0);

BEGIN;
  UPDATE accounts SET balance = balance - 30 WHERE id = 'alice';
  UPDATE accounts SET balance = balance + 30 WHERE id = 'bob';
COMMIT;      -- both updates become durable together
-- crash before COMMIT?  -> both are undone on recovery
-- Alice has only $20?   -> the CHECK fails and the whole transaction aborts` },
    real: 'The acronym was coined by Haerder and Reuter in 1983; PostgreSQL, MySQL InnoDB and Oracle implement it with write-ahead logging, while Google Spanner and CockroachDB extend ACID across distributed nodes.',
    quiz: { q: 'The server crashes after the debit but before the credit. Which property guarantees the debit is undone?', options: ['Consistency', 'Isolation', 'Atomicity', 'Availability'], answer: 2, why: 'Atomicity: a transaction is all-or-nothing, so partial work is rolled back on failure.' },
  },
  {
    id: 'isolation-levels', n: 50, cat: 'database', icon: '🪟', title: 'Transaction isolation levels',
    tagline: 'Pick how much concurrent transactions can see of each other.',
    problem: "A report reads Alice's balance twice in one transaction and gets $100 then $70. Another counts 5 orders, then 6 a moment later. Fully isolating transactions is slow, so databases let you choose — and the default may not protect you.",
    idea: [
      "**Isolation** controls what one transaction can observe of others running at the same time. Weaker isolation permits *anomalies*: **dirty read** (seeing uncommitted data that may be rolled back), **non-repeatable read** (a row changes between two reads in the same transaction) and **phantom read** (a repeated query returns new rows). The SQL standard defines four levels, each forbidding more.",
      "**Read Uncommitted** allows all three. **Read Committed** (default in PostgreSQL and Oracle) prevents dirty reads. **Repeatable Read** (MySQL InnoDB default) also prevents non-repeatable reads, and, in practice, PostgreSQL's snapshot version blocks phantoms too. **Serializable** behaves as if transactions ran one after another, preventing everything including *write skew* — at the cost of more aborts or blocking.",
      "Choose the **weakest level that keeps your invariants safe**. Use Read Committed for most CRUD, Repeatable Read/snapshot for consistent reports, and Serializable (with retry logic) for tricky invariants such as “at least one doctor on call”. Remember the trade-off: stronger isolation = less concurrency.",
    ],
    steps: [
      { t: 'Choose a level', d: 'Per transaction or as the database default.' },
      { t: 'Reads follow its rules', d: 'Dirty? Snapshot per statement? Snapshot per transaction?' },
      { t: 'Conflicts are detected', d: 'Blocking on locks or aborting with a serialization error.' },
      { t: 'Retry on failure', d: 'Serialization failures are normal at high isolation.' },
    ],
    tryIt: ['Pick Read Uncommitted and run “Dirty read”: T1 sees a value that never existed.', 'Move to Read Committed: that’s gone, but “Non-repeatable read” appears.', 'Repeatable Read fixes it; “Phantom” may remain on classic implementations.', 'Serializable shows ✓ everywhere.'],
    terms: [{ t: 'Dirty read', d: 'Reading data another transaction hasn’t committed.' }, { t: 'Phantom read', d: 'The same query returns a different set of rows.' }, { t: 'Write skew', d: 'Two transactions each read overlapping data and write different rows, breaking an invariant.' }],
    use: ['Read Committed: most OLTP workloads.', 'Repeatable Read / snapshot: consistent reports.', 'Serializable: strict invariants, with retries.'],
    watch: ['Defaults differ between databases.', 'Higher levels increase aborts and blocking.', 'Assuming “transaction” means “fully isolated”.'],
    code: { title: 'PostgreSQL: choose the level per transaction', lang: 'sql', src: `BEGIN ISOLATION LEVEL REPEATABLE READ;
  SELECT SUM(balance) FROM accounts;        -- consistent snapshot for the whole report
  SELECT COUNT(*) FROM orders;              -- same snapshot, no surprises
COMMIT;

BEGIN ISOLATION LEVEL SERIALIZABLE;
  -- ... on-call doctor logic ...
COMMIT;   -- may fail with SQLSTATE 40001: catch it and RETRY the whole transaction` },
    real: 'PostgreSQL implements Serializable Snapshot Isolation (SSI); Oracle’s “serializable” is actually snapshot isolation and still allows write skew; MySQL InnoDB defaults to Repeatable Read, while most others default to Read Committed.',
    quiz: { q: 'Within one transaction you run the same `SELECT` twice and see a different value because another transaction committed in between. Which anomaly is that?', options: ['Dirty read', 'Non-repeatable read', 'Lost update', 'Deadlock'], answer: 1, why: 'A committed change to an already-read row between two reads is a non-repeatable read; Repeatable Read or higher prevents it.' },
  },
  {
    id: 'deadlocks', n: 51, cat: 'database', icon: '🔒', title: 'Database deadlocks',
    tagline: 'Two transactions each hold what the other needs — and both wait forever.',
    problem: "Transaction 1 updates account A then B. Transaction 2, at the same moment, updates B then A. Each locks one row and waits for the other. Neither can proceed and your API requests hang until something is killed.",
    idea: [
      "A **deadlock** is a cycle of transactions each waiting for a lock held by the next. All four conditions must hold: mutual exclusion, hold-and-wait, no preemption and **circular wait**. Databases detect them — building a *wait-for graph* and aborting one **victim** with an error (PostgreSQL `40P01`, MySQL 1213) — or fall back on **lock timeouts**.",
      "Prevention beats detection. **Acquire locks in a consistent global order** (always lower account ID first) so a cycle can't form. Keep transactions **short**, touch as few rows as possible, avoid user interaction inside a transaction, index the columns you filter on (to avoid locking whole ranges), and use `SELECT … FOR UPDATE` deliberately (lesson 53). Prefer smaller isolation levels where safe.",
      "Deadlocks will still occasionally happen under load, so make the transaction **retryable**: catch the deadlock error and rerun the whole unit of work (with a small jittered backoff). Monitor deadlock counts and log the competing statements — they're a design smell that usually points at inconsistent lock order.",
    ],
    steps: [
      { t: 'T1 locks A', d: 'It now holds an exclusive lock on row A.' },
      { t: 'T2 locks B', d: 'T2 holds B.' },
      { t: 'Each wants the other’s row', d: 'T1 waits for B, T2 waits for A — a cycle.' },
      { t: 'The database breaks the tie', d: 'It aborts a victim; the survivor continues. Victim retries.' },
    ],
    tryIt: ['Opposite order + detector OFF: step through and see both hang.', 'Turn the detector ON: one transaction is rolled back.', 'Switch to “Same order”: no deadlock ever.', 'Notice the rule: consistent order removes the cycle.'],
    terms: [{ t: 'Wait-for graph', d: 'Edges from a waiting transaction to the one it waits on; a cycle means deadlock.' }, { t: 'Victim', d: 'The transaction aborted to break a deadlock.' }, { t: 'Lock ordering', d: 'Always acquiring locks in the same global order.' }],
    use: ['Any code that updates multiple rows/tables in one transaction.', 'Transfers and inventory moves between two entities.', 'Batch jobs competing with online traffic.'],
    watch: ['Retrying only the failed statement instead of the whole transaction.', 'Long transactions widening the deadlock window.', 'Missing indexes causing gap/range locks.'],
    code: { title: 'Lock in a stable order, and retry on deadlock', lang: 'js', src: `async function transfer(from, to, amount) {
  const [first, second] = from < to ? [from, to] : [to, from];     // consistent order
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.tx(async (t) => {
        await t.query('SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE', [first]);
        await t.query('SELECT 1 FROM accounts WHERE id = $1 FOR UPDATE', [second]);
        await t.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [amount, from]);
        await t.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
      });
    } catch (e) {
      if (e.code !== '40P01' || attempt >= 3) throw e;                // deadlock detected
      await sleep(Math.random() * 50 * 2 ** attempt);                  // jittered backoff
    }
  }
}` },
    real: 'PostgreSQL checks for deadlocks after `deadlock_timeout` (1 s by default); MySQL InnoDB detects them immediately and rolls back the cheapest transaction. `SHOW ENGINE INNODB STATUS` prints the latest deadlock.',
    quiz: { q: 'The most effective way to prevent most deadlocks between multi-row updates is to:', options: ['Use a bigger server', 'Always acquire locks in the same order', 'Disable transactions', 'Increase the isolation level'], answer: 1, why: 'A consistent lock order makes a circular wait impossible, removing the cycle at the heart of every deadlock.' },
  },
  {
    id: 'race-conditions', n: 52, cat: 'reliability', icon: '🏁', title: 'Race conditions',
    tagline: 'When the result depends on who finishes first.',
    problem: "Two users like the same post at the same instant. Each request reads `likes = 10`, adds one and writes `11`. Two likes happened; the counter says one. At scale you lose thousands of updates and never see an error.",
    idea: [
      "A **race condition** occurs when correctness depends on the timing or interleaving of concurrent operations. The classic form is **read-modify-write** (a lost update): `read → compute → write` isn't atomic, so another actor can slip in between. Others are **check-then-act** (“if seat free, book it” — two bookings), and **TOCTOU** (time-of-check to time-of-use) bugs in files and permissions.",
      "Races are non-deterministic: they pass your tests and fail in production under load. Fixes remove the gap: **atomic operations** (`UPDATE … SET likes = likes + 1`, Redis `INCR`), **locks** (pessimistic, lesson 53), **optimistic concurrency** (version column + retry), **unique constraints** that let the database arbitrate, **transactions with the right isolation** (lesson 50), single-writer designs (a queue or actor per entity) and idempotent operations (lesson 25).",
      "Don't try to solve with `sleep()` or in-process mutexes when you have multiple servers — a lock in one process doesn't protect another. The source of truth (the database) must enforce the rule.",
    ],
    steps: [
      { t: 'Two requests read the same value', d: 'Both see likes = 10.' },
      { t: 'Each computes locally', d: 'Both decide the new value is 11.' },
      { t: 'Both write', d: 'The last write wins; one increment is lost.' },
      { t: 'Make it atomic', d: 'Push the arithmetic into one indivisible operation.' },
    ],
    tryIt: ['Run 1,000 likes with 1 client: exact.', 'Raise concurrency to 20 in the non-atomic mode: updates vanish.', 'Increase latency: more overlap, more loss.', 'Tick “Atomic increment”: lost = 0 at any concurrency.'],
    terms: [{ t: 'Lost update', d: 'A write overwritten by another based on stale data.' }, { t: 'Check-then-act', d: 'A decision based on state that may already be stale.' }, { t: 'Atomic operation', d: 'An indivisible step no other actor can interleave with.' }],
    use: ['Counters, balances, stock levels, seat/slot reservation.', 'Anything read-modify-write across requests.', 'Unique usernames and one-time tokens.'],
    watch: ['In-process locks don’t span multiple servers.', 'Races hide until real concurrency arrives.', '“It works on my machine” single-threaded testing.'],
    code: { title: 'Race vs. atomic update', lang: 'sql', src: `-- RACY: read-modify-write in the application
--   likes = SELECT likes FROM posts WHERE id = 7;   -- both read 10
--   UPDATE posts SET likes = <likes + 1> ...;       -- both write 11

-- SAFE: one atomic statement, the database serialises row access
UPDATE posts SET likes = likes + 1 WHERE id = 7;

-- Check-then-act made safe by a constraint instead of an IF:
CREATE UNIQUE INDEX one_booking_per_seat ON bookings (show_id, seat_no);
INSERT INTO bookings (show_id, seat_no, user_id) VALUES (3, 'A12', 42);  -- second insert fails` },
    real: 'The Therac-25 radiation overdoses involved a race condition; ticketing sites, flash sales and banking ledgers regularly hit lost-update bugs, which is why Redis `INCR` and SQL `UPDATE … SET x = x + 1` exist.',
    quiz: { q: 'Two servers each run `if (stock > 0) { stock--; }` against the DB. What fixes the oversell?', options: ['A mutex inside each server process', 'An atomic conditional update such as `UPDATE … SET stock = stock - 1 WHERE stock > 0`', 'Adding more servers', 'A longer timeout'], answer: 1, why: 'The check and the decrement must be a single atomic step in the shared data store; per-process locks can’t coordinate across servers.' },
  },
  {
    id: 'locking', n: 53, cat: 'database', icon: '🔐', title: 'Optimistic vs pessimistic locking',
    tagline: 'Assume conflicts are rare and verify — or assume they’re common and lock.',
    problem: "Two editors open the same product, change different fields and both hit Save. The last save silently erases the first edit. You need a rule for who wins — without freezing the whole table.",
    idea: [
      "**Pessimistic locking** assumes conflicts are likely: lock the row *before* working (`SELECT … FOR UPDATE`). Others wait until you commit. No lost updates and no retries — but it holds locks (hurting concurrency, risking deadlocks, lesson 51) even when nobody would have conflicted, and a user who goes to lunch with a row locked is a disaster.",
      "**Optimistic locking** assumes conflicts are rare: read freely, and at write time check nothing changed — usually a **version** (or `updated_at`) column: `UPDATE … SET …, version = version + 1 WHERE id = ? AND version = ?`. If 0 rows are updated, someone else won: re-read and retry (or show the user a conflict). It holds no locks, scales well under low contention and works over stateless HTTP (the version is the `ETag` / `If-Match` header).",
      "**Choose by contention.** Low contention, long think-time, web forms → optimistic. High contention on a hot row (inventory, counters, ledger), short critical section → pessimistic or an atomic update. Under heavy contention optimistic retries burn CPU and starve (livelock), so cap retries.",
    ],
    steps: [
      { t: 'Read the row (and its version)', d: 'Pessimistic: lock it now. Optimistic: remember version = 7.' },
      { t: 'Compute the change', d: 'Locally, taking as long as needed.' },
      { t: 'Write with a guard', d: 'Optimistic: WHERE version = 7. Pessimistic: you already hold the lock.' },
      { t: 'Handle conflict', d: 'Optimistic: 0 rows updated → retry/merge. Pessimistic: waited already.' },
    ],
    tryIt: ['Strategy “None”, contention 40%: lost updates appear.', 'Switch to Optimistic: no loss, but see the retries.', 'Pessimistic: no loss, no retries, but everyone queues.', 'Slide contention 5% → 90% and watch which wins on time per update.'],
    terms: [{ t: 'Version column', d: 'A counter incremented on each update to detect concurrent changes.' }, { t: 'ETag / If-Match', d: 'HTTP headers carrying the version for optimistic concurrency.' }, { t: 'SELECT FOR UPDATE', d: 'Locks selected rows until commit.' }],
    use: ['Optimistic: web forms, document edits, low-contention rows.', 'Pessimistic: hot rows, financial postings, short critical sections.', 'ETags for HTTP resource updates.'],
    watch: ['Optimistic retry storms under contention.', 'Pessimistic locks held across user think-time or network calls.', 'Forgetting to check the affected-row count.'],
    code: { title: 'Optimistic (version check) vs pessimistic (FOR UPDATE)', lang: 'sql', src: `-- OPTIMISTIC: no locks; detect the conflict at write time
UPDATE products
   SET price = 19.99, version = version + 1
 WHERE id = 7 AND version = 3;          -- 0 rows affected? someone else saved first -> retry

-- PESSIMISTIC: lock first, then change
BEGIN;
  SELECT price FROM products WHERE id = 7 FOR UPDATE;   -- others block here
  UPDATE products SET price = 19.99 WHERE id = 7;
COMMIT;` },
    real: 'JPA/Hibernate’s `@Version`, Rails’ `lock_version`, DynamoDB conditional writes and HTTP `If-Match` are optimistic; MySQL/PostgreSQL `SELECT … FOR UPDATE` and SQL Server `UPDLOCK` are pessimistic.',
    quiz: { q: 'A hot inventory row is updated by hundreds of concurrent checkouts. Which approach usually behaves better?', options: ['Optimistic locking with unlimited retries', 'Pessimistic locking or an atomic conditional update', 'No locking at all', 'Longer transactions'], answer: 1, why: 'With high contention optimistic attempts collide and retry repeatedly; serialising access (or an atomic update) wastes less work.' },
  },
  {
    id: 'distributed-locking', n: 54, cat: 'reliability', icon: '🗝️', title: 'Distributed locking',
    tagline: 'Mutual exclusion across machines — and why leases need fencing tokens.',
    problem: "Only one worker should run the nightly invoice job, or update a shared file. A lock in your process memory can't stop the instance on another server — and the “lock holder” might freeze and wake up long after its lock expired.",
    idea: [
      "A **distributed lock** gives mutual exclusion across processes and machines, typically via a shared store: Redis (`SET key token NX PX 30000`), ZooKeeper/etcd (ephemeral nodes, leases) or a database row. Because a crashed holder can't release, locks are **leases with a TTL**: they expire automatically so the system can't deadlock forever.",
      "The danger: a lease expires while the holder is merely **paused** (long GC pause, VM stall, slow network). A second client acquires the lock, then the first wakes up and — believing it still holds the lock — writes too. Time-based locks alone *cannot* guarantee safety. The fix is a **fencing token**: every acquisition returns a monotonically increasing number, and the protected resource rejects writes with a token lower than one it has already seen.",
      "Prefer to avoid locks when you can: use idempotent operations, a queue with a single consumer per key, optimistic concurrency, or **leader election** (lesson 33). When you must lock, release only if you still own it (compare the token), set a sensible TTL, and add fencing for correctness-critical work. Redis Redlock is debated; for strict safety use consensus-based systems (etcd, ZooKeeper).",
    ],
    steps: [
      { t: 'Acquire with a TTL', d: 'SET lock token NX PX ttl; only one caller succeeds.' },
      { t: 'Do the critical work', d: 'Ideally shorter than the TTL, and renew if long.' },
      { t: 'Attach the fencing token', d: 'Send it with each write to the protected resource.' },
      { t: 'Release safely', d: 'Delete only if the stored token is still yours.' },
    ],
    tryIt: ['Pause shorter than the TTL: everything is fine.', 'Make the pause longer than the TTL with fencing OFF: both clients write — corruption.', 'Turn fencing ON: the stale write is rejected.', 'Lengthen the TTL — it reduces but never removes the risk.'],
    terms: [{ t: 'Lease', d: 'A lock that expires automatically after a time-to-live.' }, { t: 'Fencing token', d: 'An increasing number that lets storage reject stale lock holders.' }, { t: 'Redlock', d: 'A Redis multi-node locking algorithm, with a contested safety argument.' }],
    use: ['Cron-like jobs that must run on one node.', 'Coordinating access to a shared external resource.', 'Leader election built on leases.'],
    watch: ['Assuming a held lock is still valid after a pause.', 'Releasing someone else’s lock (no ownership check).', 'Clock drift breaking time-based reasoning.'],
    code: { title: 'Redis lease with safe release (Lua) and a fencing token', lang: 'js', src: `const token = crypto.randomUUID();
const ok = await redis.set('lock:invoice-job', token, { NX: true, PX: 30000 });
if (!ok) return;                                        // someone else holds it

const fence = await redis.incr('lock:invoice-job:fence'); // monotonically increasing
try {
  await storage.write(data, { fence });                   // storage rejects lower fences
} finally {
  // release ONLY if we still own it
  await redis.eval("if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end", { keys: ['lock:invoice-job'], arguments: [token] });
}` },
    real: 'Martin Kleppmann’s “How to do distributed locking” explains the pause problem and fencing tokens; Google’s Chubby, ZooKeeper and etcd provide lease-based locks, and HDFS uses fencing to avoid split-brain NameNodes.',
    quiz: { q: 'Why can a client holding a TTL lock still corrupt data?', options: ['Redis is slow', 'It may pause past the TTL, lose the lock, then wake up and write anyway', 'TTLs are not supported', 'Locks are always released instantly'], answer: 1, why: 'Leases expire independently of the holder; fencing tokens let the resource reject a stale holder’s write.' },
  },
  {
    id: 'eventual-consistency', n: 55, cat: 'database', icon: '⏳', title: 'Eventual consistency',
    tagline: 'Replicas may disagree for a while — design so they converge.',
    problem: "A user adds milk on their phone and eggs on their laptop while the two replicas can't talk. When they reconnect, “last write wins” silently throws away one of the items. Strong consistency across the globe would have blocked both writes.",
    idea: [
      "**Eventual consistency** guarantees that if no new updates arrive, all replicas will *eventually* converge to the same value. It's the price of availability and low latency across regions (CAP, lesson 23): writes are accepted locally and replicated asynchronously, so readers may see **stale** data for a short while. DynamoDB, Cassandra, S3 (formerly), DNS and most caches work this way.",
      "The hard part is **conflicts**: concurrent writes to different replicas. Options: **last-write-wins** (simple, but loses data and depends on clocks), **version vectors** with application-level merge, and **CRDTs** (conflict-free replicated data types — counters, sets, maps — designed so that merges are commutative and always converge, used in collaborative editors and Riak). Also **anti-entropy** (periodic sync, Merkle trees) and **read repair** push replicas together.",
      "Design for it: show optimistic UI, offer **read-your-writes** or monotonic-read guarantees for the user's own session, use idempotent updates, and reserve strong consistency (quorums, consensus) for the few things that need it — balances, inventory counts, uniqueness.",
    ],
    steps: [
      { t: 'Write locally, acknowledge fast', d: 'Any replica accepts the update.' },
      { t: 'Replicate asynchronously', d: 'Changes propagate in the background (gossip, logs).' },
      { t: 'Detect conflicts', d: 'Concurrent edits to the same data are noticed on sync.' },
      { t: 'Merge deterministically', d: 'LWW, application merge, or a CRDT so all replicas converge.' },
    ],
    tryIt: ['Add “milk” on Phone and “eggs” on Laptop while offline.', 'Press “Sync” with Last-write-wins: one item is lost.', 'Reset, choose “Merge (CRDT set)”, repeat: both items survive.', 'Notice the replicas disagree until you sync.'],
    terms: [{ t: 'Convergence', d: 'All replicas reach the same state eventually.' }, { t: 'CRDT', d: 'A data type whose merge is commutative, associative and idempotent.' }, { t: 'Read-your-writes', d: 'A client always sees its own earlier writes.' }],
    use: ['Geo-distributed, always-on data (carts, feeds, presence).', 'Offline-first and collaborative apps.', 'Caches, DNS, search indexes.'],
    watch: ['LWW silently discarding concurrent updates.', 'Stale reads surprising users right after they write.', 'Clock skew when using timestamps for ordering.'],
    code: { title: 'A grow-only set CRDT merges by union', lang: 'js', src: `// G-Set: add-only set. merge = union, which is commutative, associative, idempotent
class GSet {
  constructor(items = []) { this.items = new Set(items); }
  add(x)        { this.items.add(x); }
  merge(other)  { return new GSet([...this.items, ...other.items]); }
}

const phone  = new GSet(); phone.add('milk');
const laptop = new GSet(); laptop.add('eggs');
// any sync order, any number of times -> same result on both sides
const merged = phone.merge(laptop);       // { milk, eggs }` },
    real: 'Amazon’s Dynamo shopping cart merged conflicting carts (and occasionally resurrected deleted items); Figma, Apple Notes and Riak use CRDT-style techniques, and DynamoDB offers per-request strongly consistent reads.',
    quiz: { q: 'Two replicas accept different updates concurrently while partitioned. Which strategy keeps both users’ changes?', options: ['Last-write-wins by timestamp', 'A mergeable data type (CRDT) or application-level merge', 'Rejecting the second replica forever', 'Rebooting a node'], answer: 1, why: 'LWW discards one side; deterministic merging (e.g., set union) preserves both.' },
  },
  {
    id: 'dead-letter-queue', n: 56, cat: 'reliability', icon: '☠️', title: 'Dead letter queue (DLQ)',
    tagline: 'A parking lot for messages that keep failing.',
    problem: "One malformed message crashes its consumer every time. The broker redelivers it forever, it sits at the head of the queue and blocks everything behind it. This *poison message* has stopped your whole pipeline.",
    idea: [
      "A **dead letter queue** is a separate queue where messages go after they fail processing too many times (the **max receive / retry count**) or expire. Instead of looping forever and blocking healthy traffic, the poison message is set aside, along with its failure metadata, for inspection and repair. SQS, RabbitMQ, Kafka (as a dead-letter *topic*), Azure Service Bus and Pub/Sub all support the pattern.",
      "Handle failures in layers: **retry transient errors** with backoff (lesson 16), route **non-retryable errors** (bad schema, validation) straight to the DLQ, and keep consumers **idempotent** (lesson 25) because retries redeliver. Operationally, a DLQ needs **ownership**: alert when its depth is above zero, include the error reason and original headers, and provide a **redrive** tool to replay messages after the bug is fixed.",
      "A DLQ is not a trash can. Messages sitting unattended mean lost orders or emails. Set retention longer than the main queue, monitor age and depth, and treat each arrival as a bug report.",
    ],
    steps: [
      { t: 'Consumer fails', d: 'The message isn’t acknowledged and becomes visible again.' },
      { t: 'Count attempts', d: 'The broker tracks how many times it was received.' },
      { t: 'Exceed the limit', d: 'After N failures it moves to the dead-letter queue.' },
      { t: 'Inspect and redrive', d: 'Fix the bug, then replay messages to the main queue.' },
    ],
    tryIt: ['Run with the DLQ off: a poison message stalls the whole queue.', 'Turn the DLQ on with max attempts 3: the queue keeps flowing.', 'Press “Fix the bug & redrive” to replay the dead letters.', 'Raise max attempts and see how much time is wasted retrying a hopeless message.'],
    terms: [{ t: 'Poison message', d: 'A message that always fails to process.' }, { t: 'Redrive', d: 'Moving messages from the DLQ back to the source queue.' }, { t: 'Head-of-line blocking', d: 'A stuck item at the front delays everything behind it.' }],
    use: ['Any queue or stream consumer in production.', 'Webhook and event processing with unreliable payloads.', 'Workflows needing human review of failures.'],
    watch: ['Unmonitored DLQs silently losing work.', 'Retrying non-retryable errors wastes capacity.', 'Replaying into a still-broken consumer creates loops.'],
    code: { title: 'SQS: redrive policy to a dead-letter queue (Terraform)', lang: 'hcl', src: `resource "aws_sqs_queue" "orders_dlq" {
  name                      = "orders-dlq"
  message_retention_seconds = 1209600          # keep 14 days for investigation
}
resource "aws_sqs_queue" "orders" {
  name                       = "orders"
  visibility_timeout_seconds = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.orders_dlq.arn
    maxReceiveCount     = 5                    # after 5 failed receives -> DLQ
  })
}
resource "aws_cloudwatch_metric_alarm" "dlq_not_empty" {
  alarm_name = "orders-dlq-not-empty"  namespace = "AWS/SQS"  metric_name = "ApproximateNumberOfMessagesVisible"
  dimensions = { QueueName = "orders-dlq" }  statistic = "Maximum"  period = 60  evaluation_periods = 1
  threshold = 0  comparison_operator = "GreaterThanThreshold"
}` },
    real: 'AWS SQS and SNS, RabbitMQ (dead-letter exchanges), Azure Service Bus and Google Pub/Sub provide native DLQs; Uber’s Kafka platform popularised retry + dead-letter topics to avoid blocking partitions.',
    quiz: { q: 'What is the main purpose of a dead letter queue?', options: ['Speed up the main queue', 'Isolate repeatedly failing messages so they don’t block healthy ones', 'Store all successful messages', 'Encrypt messages'], answer: 1, why: 'It parks poison messages for inspection and later redrive, preventing endless retries and head-of-line blocking.' },
  },
  {
    id: 'backpressure', n: 57, cat: 'reliability', icon: '🚰', title: 'Backpressure',
    tagline: 'When the consumer is slower than the producer, tell the producer to slow down.',
    problem: "A fast producer writes 1,000 events/s into a consumer that handles 400/s. The in-memory buffer grows, latency climbs from milliseconds to minutes, memory runs out and the whole service is killed by the OOM-killer.",
    idea: [
      "**Backpressure** is a feedback signal from a slow consumer to its producers so the flow matches what the system can actually handle. Without it, the excess has to go *somewhere*: an **unbounded buffer** (latency explodes, then out-of-memory), **dropped data** (load shedding), or a **cascading failure** as overload spreads upstream.",
      "Mechanisms: **bounded queues** that block or reject when full (thread pools, lesson 45); **pull-based** consumption (the consumer asks for N items — Reactive Streams `request(n)`, Kafka polling); **credit/window** schemes (TCP flow control, HTTP/2, gRPC); **HTTP 429/503 + Retry-After**; **rate limiting** at the edge (lesson 7); and deliberate **load shedding** (drop low-priority work) when slowing down isn't possible.",
      "Choose the policy consciously: **block** (lossless, but propagates delay), **drop** (keep latency, lose data), **sample/coalesce** (keep only the latest value) or **scale out** the consumer (autoscale, lesson 4). Whatever you pick, *bound everything* and expose queue depth as a metric.",
    ],
    steps: [
      { t: 'Bound the buffer', d: 'Pick a maximum size or lag.' },
      { t: 'Signal fullness', d: 'Block, return 429, or withhold demand.' },
      { t: 'Producer adapts', d: 'It slows, queues upstream, retries later or sheds load.' },
      { t: 'Scale or shed', d: 'Add consumers, or deliberately drop what can’t be served.' },
    ],
    tryIt: ['Producer 60/s vs consumer 40/s with an unbounded buffer: watch it climb and crash.', 'Switch to “Drop when full”: latency stays low but data is lost.', 'Switch to “Backpressure”: nothing lost, producer slows to match.', 'Raise the consumer rate above the producer: all modes look fine — until it isn’t.'],
    terms: [{ t: 'Bounded buffer', d: 'A queue with a fixed maximum size.' }, { t: 'Load shedding', d: 'Deliberately refusing some work to protect the rest.' }, { t: 'Reactive Streams', d: 'A standard for async streams with non-blocking backpressure.' }],
    use: ['Stream and event pipelines (Kafka, Flink, RxJS).', 'Services with finite thread/connection pools.', 'Network protocols and gateways.'],
    watch: ['Unbounded queues hide overload until they crash.', 'Blocking can propagate delay all the way to users.', 'Dropping silently without metrics.'],
    code: { title: 'Node streams: respect backpressure with pipeline', lang: 'js', src: `import { pipeline } from 'node:stream/promises';
import { createReadStream, createWriteStream } from 'node:fs';

// pipeline() pauses the fast reader whenever the slow writer's buffer is full
await pipeline(createReadStream('huge.log'), parseLines, createWriteStream('out.ndjson'));

// Manual: honour write()'s return value
import { once } from 'node:events';
async function send(sock, chunks) {
  for (const chunk of chunks) {
    if (!sock.write(chunk)) await once(sock, 'drain');   // buffer full -> wait for the consumer
  }
}` },
    real: 'TCP’s sliding window, gRPC/HTTP2 flow control, Reactive Streams (Akka Streams, Project Reactor), Kafka consumer lag, and Netflix’s adaptive concurrency limits are all backpressure mechanisms.',
    quiz: { q: 'Which is a classic symptom of a missing backpressure mechanism?', options: ['Latency falling', 'An ever-growing queue ending in out-of-memory', 'Lower CPU use', 'More cache hits'], answer: 1, why: 'When input outpaces output and nothing pushes back, the buffer grows without bound until resources run out.' },
  },
  {
    id: 'two-phase-commit', n: 58, cat: 'architecture', icon: '🤝', title: 'Two-phase commit (2PC)',
    tagline: 'All participants agree to commit, or nobody does.',
    problem: "A transaction spans two databases. Database A commits, then B fails. Now the data is inconsistent and there's no single log to roll back both. You want the atomicity of ACID across machines.",
    idea: [
      "**Two-phase commit** is a protocol where a **coordinator** drives a distributed atomic commit. **Phase 1 — Prepare (vote):** the coordinator asks every participant “can you commit?” Each persists its changes durably, holds its locks and replies *yes* or *no*. **Phase 2 — Commit/Abort:** if *all* said yes the coordinator logs the decision and tells everyone to commit; otherwise it tells everyone to abort.",
      "It gives atomicity, but at a price. It's **blocking**: if the coordinator crashes after participants voted yes, they are stuck **in doubt**, holding locks until it recovers. It's slow (multiple round trips, synchronous disk writes), reduces availability (every participant must be up) and couples services tightly. Three-phase commit and Paxos/Raft-based commit (Spanner, CockroachDB) reduce blocking.",
      "That's why microservices usually avoid 2PC in favour of **sagas** (lesson 32) with compensations, or the **outbox** pattern (lesson 60). 2PC remains in XA transactions between a database and a message broker, and inside distributed databases where one vendor controls all the participants.",
    ],
    steps: [
      { t: 'Prepare', d: 'Coordinator: “can you commit?” Participants write to their log and lock.' },
      { t: 'Vote', d: 'Each answers YES (promise to commit) or NO.' },
      { t: 'Decide', d: 'All YES → COMMIT; any NO or timeout → ABORT; decision logged.' },
      { t: 'Complete', d: 'Participants apply the decision and release locks.' },
    ],
    tryIt: ['Scenario “All vote yes”: everyone commits.', '“One votes no”: everyone aborts — atomic.', '“Coordinator crashes after prepare”: participants are blocked, holding locks.', 'Count how many round trips even the happy path needs.'],
    terms: [{ t: 'Coordinator', d: 'The node that runs the protocol and records the decision.' }, { t: 'In-doubt', d: 'A prepared participant that doesn’t know the outcome yet.' }, { t: 'XA', d: 'The standard interface for 2PC between resource managers.' }],
    use: ['Atomic writes across databases under one vendor’s control.', 'Distributed SQL engines internally.', 'Legacy XA transactions (DB + JMS).'],
    watch: ['Coordinator failure blocks participants and holds locks.', 'Latency and availability cost of synchronous voting.', 'Not suitable across independently owned services.'],
    code: { title: 'Coordinator sketch', lang: 'js', src: `async function twoPhaseCommit(participants, txId) {
  // Phase 1: prepare — participants persist + lock, then vote
  const votes = await Promise.allSettled(participants.map((p) => p.prepare(txId)));
  const allYes = votes.every((v) => v.status === 'fulfilled' && v.value === 'YES');

  await log.write(txId, allYes ? 'COMMIT' : 'ABORT');        // the decision is durable BEFORE telling anyone

  // Phase 2: tell everyone; retry until acknowledged (participants may be in doubt)
  await Promise.all(participants.map((p) => retryForever(() => (allYes ? p.commit(txId) : p.abort(txId)))));
  return allYes;
}` },
    real: 'PostgreSQL (`PREPARE TRANSACTION`), MySQL XA, Java JTA and Spanner’s cross-shard commits use 2PC variants; Google Spanner layers it on top of Paxos groups to avoid coordinator blocking.',
    quiz: { q: 'What is the main weakness of two-phase commit?', options: ['It can’t abort', 'It is blocking: a failed coordinator can leave participants stuck holding locks', 'It needs no logs', 'It only works with one database'], answer: 1, why: 'After voting yes, participants must wait for the coordinator’s decision and cannot unilaterally commit or abort.' },
  },
];
