export const MORE5 = [
  {
    id: 'event-sourcing', n: 59, cat: 'architecture', icon: '📜', title: 'Event sourcing',
    tagline: 'Store what happened, not just what is.',
    problem: "A customer disputes a charge. Your `accounts` table says the balance is $42, but not *how* it got there. Updates overwrote history, so you can't audit, replay, or answer “what was the balance last Tuesday?”",
    idea: [
      "In **event sourcing** the source of truth is an **append-only log of immutable events** (`AccountOpened`, `Deposited(50)`, `Withdrawn(30)`), not the current state. The current state is derived by **folding** (replaying) the events: `state = events.reduce(apply, initial)`. Nothing is updated in place or deleted; corrections are new events (`DepositReversed`).",
      "You get a perfect **audit trail**, **time travel** (rebuild state at any moment), the ability to build **new read models** retroactively by replaying history (pair it with CQRS, lesson 24) and natural integration through events (lesson 29). To keep reads fast you store **snapshots** every N events and replay only the tail, and keep derived **projections** in whichever store suits the query.",
      "The costs are real: a different mental model, **event schema evolution** (old events live forever — version and upcast them), eventual consistency for projections, harder ad-hoc queries and GDPR erasure (crypto-shredding is one answer). Use it where history *is* the business — finance, orders, logistics, collaborative editing — not as a default for CRUD.",
    ],
    steps: [
      { t: 'Validate the command', d: 'Check current state: can this withdrawal happen?' },
      { t: 'Append an event', d: 'Record the fact in the log; never edit past events.' },
      { t: 'Project state', d: 'Fold events (from the latest snapshot) into current state and read models.' },
      { t: 'Replay when needed', d: 'Rebuild, audit or create a new view from history.' },
    ],
    tryIt: ['Deposit and withdraw a few times: events append, balance is derived.', 'Drag “Replay up to event” back: state at that moment.', 'Try overdrawing: the command is rejected, no event is written.', 'Change snapshot interval: fewer events replayed per read.'],
    terms: [{ t: 'Event', d: 'An immutable fact that happened, named in the past tense.' }, { t: 'Projection', d: 'A read model built by folding events.' }, { t: 'Snapshot', d: 'A saved state at event N to avoid replaying everything.' }],
    use: ['Financial ledgers and anything audit-heavy.', 'Domains with rich history (orders, shipments).', 'Systems needing many different read views.'],
    watch: ['Event schema evolution is permanent.', 'Replaying huge streams without snapshots.', 'Treating it as a general-purpose CRUD replacement.'],
    code: { title: 'Fold events into state', lang: 'js', src: `const apply = (state, e) => {
  switch (e.type) {
    case 'Deposited': return { ...state, balance: state.balance + e.amount };
    case 'Withdrawn': return { ...state, balance: state.balance - e.amount };
    default:          return state;
  }
};

const load = (events, snapshot = { balance: 0, version: 0 }) =>
  events.slice(snapshot.version).reduce(apply, snapshot);       // replay only the tail

function withdraw(events, amount) {
  if (load(events).balance < amount) throw new Error('insufficient funds');   // command check
  return [...events, { type: 'Withdrawn', amount, at: Date.now() }];          // append only
}` },
    real: 'Banks’ ledgers, Git (a DAG of commits), Kafka-based pipelines and EventStoreDB follow this model; Greg Young coined the pairing with CQRS, and Axon and Marten are popular frameworks.',
    quiz: { q: 'In event sourcing, how do you fix a wrongly recorded deposit?', options: ['Update the old event', 'Delete the event from the log', 'Append a compensating/correcting event', 'Truncate the table'], answer: 2, why: 'Events are immutable facts; corrections are new events, preserving a complete history.' },
  },
  {
    id: 'transactional-outbox', n: 60, cat: 'architecture', icon: '📤', title: 'Transactional outbox pattern',
    tagline: 'Save the data and the event in one transaction, then publish reliably.',
    problem: "The Orders service saves an order, then publishes `OrderPlaced` to Kafka. If it crashes between the two, the order exists but no one hears about it. Publish first and the event can exist for an order that was rolled back. You can't atomically write to a DB and a broker.",
    idea: [
      "This is the **dual-write problem**: two systems can't be updated in one atomic step, so some failure window always leaves them inconsistent. The **transactional outbox** removes it. In the *same database transaction* that changes business data, insert a row into an **outbox** table describing the event. Both commit or neither does (ACID, lesson 49).",
      "A separate **relay** (a polling publisher, or CDC reading the log — lesson 61, such as Debezium) reads unsent outbox rows, publishes them to the broker and marks them sent. If the relay crashes after publishing but before marking, the event is sent again — so delivery is **at-least-once**, and consumers must be **idempotent** (lessons 25, 68). Order can be preserved per aggregate by key/sequence.",
      "It's the standard way to make “update DB *and* notify others” reliable without 2PC (lesson 58), and a building block for sagas (lesson 32) and event-driven systems (lesson 29). Clean up processed rows periodically and monitor the outbox backlog.",
    ],
    steps: [
      { t: 'One local transaction', d: 'INSERT the order and the outbox event together.' },
      { t: 'Commit', d: 'Both are durable, or neither is.' },
      { t: 'Relay polls / tails the log', d: 'Reads unpublished outbox rows.' },
      { t: 'Publish and mark sent', d: 'At-least-once; consumers dedupe by event id.' },
    ],
    tryIt: ['Mode “Dual write”, crash chance 20%, place 100 orders: events are lost.', 'Switch to “Outbox”: lost events = 0.', 'Raise “relay failure” to see duplicates appear (not losses).', 'Idempotent consumers turn at-least-once into exactly-once effects.'],
    terms: [{ t: 'Dual write', d: 'Writing to two systems without a shared transaction.' }, { t: 'Relay', d: 'Process that moves outbox rows to the broker.' }, { t: 'At-least-once', d: 'Messages may be redelivered, never lost.' }],
    use: ['Publishing events after DB changes.', 'Saga steps that must emit reliably.', 'Keeping search/cache/analytics in sync.'],
    watch: ['Duplicates: consumers must dedupe.', 'Outbox table growth without cleanup.', 'Relay lag adds latency to events.'],
    code: { title: 'Write data + outbox atomically; relay publishes', lang: 'js', src: `await db.tx(async (t) => {
  const order = await t.one('INSERT INTO orders(user_id,total) VALUES($1,$2) RETURNING id', [userId, total]);
  await t.none(
    'INSERT INTO outbox(id, aggregate, type, payload) VALUES (gen_random_uuid(), $1, $2, $3)',
    ['order:' + order.id, 'OrderPlaced', JSON.stringify({ orderId: order.id, total })]);
});                                                      // committed together

// relay (separate process)
setInterval(async () => {
  const rows = await db.any('SELECT * FROM outbox WHERE sent_at IS NULL ORDER BY seq LIMIT 100 FOR UPDATE SKIP LOCKED');
  for (const r of rows) {
    await kafka.send({ topic: 'orders', key: r.aggregate, value: JSON.stringify({ id: r.id, ...r.payload }) });
    await db.none('UPDATE outbox SET sent_at = now() WHERE id = $1', [r.id]);   // crash before this = duplicate, not loss
  }
}, 500);` },
    real: 'Described on microservices.io and implemented via Debezium’s Outbox Event Router; used widely with Kafka and by frameworks such as MassTransit and Axon.',
    quiz: { q: 'The relay publishes an event but crashes before marking it as sent. What happens?', options: ['The event is lost', 'The event may be published again, so consumers must be idempotent', 'The order is rolled back', 'Kafka rejects it'], answer: 1, why: 'The outbox guarantees at-least-once delivery; duplicates are possible, so consumers deduplicate.' },
  },
  {
    id: 'cdc', n: 61, cat: 'database', icon: '🛰️', title: 'Change data capture (CDC)',
    tagline: 'Turn your database’s own log into a stream of changes.',
    problem: "Your product search index, cache and analytics warehouse must mirror the orders table. Developers sprinkle `updateSearch()` and `invalidateCache()` calls through the code; each missed or failed call leaves the copies quietly out of sync.",
    idea: [
      "**Change data capture** reads a database's **transaction log** (PostgreSQL WAL/logical decoding, MySQL binlog, MongoDB oplog — lesson 62) and emits every committed `INSERT`, `UPDATE` and `DELETE` as an ordered stream of events. Downstream systems consume that stream to stay in sync: search indexes, caches, data warehouses, other services, audit logs.",
      "Compared with the alternatives, log-based CDC is **complete** (captures every change, even from scripts and other apps), **low-impact** (no extra queries on hot tables), **ordered** and **low-latency**. Polling `updated_at` misses deletes and intermediate states; triggers add write overhead; dual writes in the application can fail half-way (lesson 60). Tools: **Debezium** (on Kafka Connect), AWS DMS, Fivetran, Postgres logical replication.",
      "Considerations: initial **snapshot** then streaming, **schema changes**, **at-least-once** delivery (consumers dedupe), log retention (a stalled consumer can make the database retain WAL and fill the disk), and the fact that events expose *table shape* — wrap them with an outbox (lesson 60) when you want clean domain events.",
    ],
    steps: [
      { t: 'Database commits a change', d: 'It is written to the transaction log first (WAL).' },
      { t: 'Connector reads the log', d: 'Debezium tails it from a stored position.' },
      { t: 'Publish change events', d: 'before/after row images go to Kafka topics.' },
      { t: 'Consumers apply them', d: 'Search, cache and warehouse update — idempotently.' },
    ],
    tryIt: ['In “App writes each copy” mode, edit rows: some copies miss updates (25% failure).', 'Switch to CDC mode and repeat: copies always match.', 'Press “Resync” in app mode to see how costly manual repair is.', 'Delete a row in each mode: polling-style copies keep ghosts.'],
    terms: [{ t: 'Logical decoding', d: 'Turning the raw log into row-level change events.' }, { t: 'Snapshot', d: 'Initial full copy before streaming changes.' }, { t: 'Debezium', d: 'Open-source CDC platform built on Kafka Connect.' }],
    use: ['Keeping search, cache and warehouse in sync.', 'Migrating databases with zero downtime.', 'Feeding event streams and audit trails.'],
    watch: ['Stalled consumers bloating WAL retention.', 'Schema changes breaking downstream.', 'Leaking internal table design as a public contract.'],
    code: { title: 'Debezium connector for PostgreSQL (Kafka Connect)', lang: 'json', src: `{
  "name": "orders-cdc",
  "config": {
    "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
    "database.hostname": "orders-db",
    "database.dbname": "shop",
    "plugin.name": "pgoutput",
    "table.include.list": "public.orders,public.order_items",
    "topic.prefix": "shop",
    "snapshot.mode": "initial",
    "tombstones.on.delete": "true"
  }
}` },
    real: 'LinkedIn’s Databus and Netflix’s DBLog pioneered log-based CDC; Debezium, AWS DMS and Google Datastream make it common for search indexing, cache invalidation (lesson 64) and warehouse pipelines.',
    quiz: { q: 'Why is log-based CDC usually more reliable than application dual writes?', options: ['It is cheaper to code', 'It captures every committed change from the transaction log, independent of app code', 'It encrypts data', 'It avoids all duplicates'], answer: 1, why: 'The log is the authoritative record of commits, so no change can be missed by a forgotten or failed application call.' },
  },
  {
    id: 'wal', n: 62, cat: 'database', icon: '🪵', title: 'Write-ahead logging (WAL)',
    tagline: 'Log the change first; apply it later — that’s how databases survive crashes.',
    problem: "Updating a table means changing scattered pages on disk. Flushing each page on every commit is slow, and a crash halfway through a multi-page change leaves the database corrupt. How do you get durability *and* speed?",
    idea: [
      "**Write-ahead logging** has one rule: **a change must be written to the log on durable storage before the data pages are modified on disk.** The log is **sequential append-only** — much faster than random page writes — and on `COMMIT` the database only needs to `fsync` the log. The modified pages stay in memory (the buffer pool) and are written lazily in the background.",
      "On a crash, **recovery** replays the log: **redo** committed changes whose pages never reached disk and **undo** (or ignore) work from transactions that never committed (this is the ARIES family of algorithms). **Checkpoints** periodically flush dirty pages and record a point from which recovery can start, letting old log segments be recycled. This is how **atomicity and durability** (lesson 49) are implemented.",
      "The same log powers more than recovery: **replication** (ship WAL to replicas — lesson 11), **point-in-time recovery** (base backup + archived WAL — lesson 14) and **CDC** (lesson 61). Append-only logs also underlie Kafka, LSM-tree stores and event sourcing (lesson 59).",
    ],
    steps: [
      { t: 'Append to the log', d: 'Record the change sequentially.' },
      { t: 'fsync on commit', d: 'The commit is acknowledged only once the log is durable.' },
      { t: 'Apply to pages lazily', d: 'Memory pages are flushed later (checkpoint).' },
      { t: 'Replay after a crash', d: 'Redo committed, ignore uncommitted, resume.' },
    ],
    tryIt: ['With WAL off: write some keys, then “Crash”: unflushed writes vanish.', 'Turn WAL on, write keys, crash, recover: nothing acknowledged is lost.', 'Press “Checkpoint” to flush pages and shorten the log.', 'Watch how many records recovery must replay.'],
    terms: [{ t: 'fsync', d: 'Forces buffered data to physical storage.' }, { t: 'Checkpoint', d: 'Flush dirty pages and mark a recovery start point.' }, { t: 'Redo / undo', d: 'Reapply committed work / roll back uncommitted work.' }],
    use: ['Understanding durability trade-offs (synchronous_commit).', 'Replication and point-in-time recovery.', 'Designing storage engines and queues.'],
    watch: ['Disabling fsync trades safety for speed.', 'Huge WAL from long transactions or idle replication slots.', 'Slow log disks throttle every commit.'],
    code: { title: 'PostgreSQL WAL settings that matter', lang: 'sql', src: `-- durability knob: wait for the WAL flush before acknowledging COMMIT
SHOW synchronous_commit;            -- on (default). 'off' = faster, may lose last ms of commits on crash

-- how often to checkpoint (flush dirty pages, bound recovery time)
ALTER SYSTEM SET checkpoint_timeout = '5min';
ALTER SYSTEM SET max_wal_size = '4GB';

-- physical/streaming replication is just shipping WAL to replicas
ALTER SYSTEM SET wal_level = 'replica';
SELECT pg_current_wal_lsn();        -- the current position in the log` },
    real: 'Every serious database (PostgreSQL, MySQL redo log, SQLite WAL mode, Oracle, SQL Server) uses WAL; ARIES (IBM, 1992) is the classic recovery algorithm, and Kafka is essentially a distributed commit log.',
    quiz: { q: 'Why must the log be written to disk before the data pages are changed?', options: ['Logs are smaller', 'So that after a crash the database can redo or undo any change using the log', 'To make queries faster', 'To compress data'], answer: 1, why: 'If a page changes without a log record, recovery has no way to know what to redo or undo.' },
  },
  {
    id: 'mvcc', n: 63, cat: 'database', icon: '🎞️', title: 'MVCC (multi-version concurrency control)',
    tagline: 'Readers don’t block writers: each transaction sees its own snapshot.',
    problem: "A long report query reads millions of rows while orders keep being updated. With plain locking either the report blocks all writes, or writes block the report. Neither is acceptable for a busy system.",
    idea: [
      "**MVCC** keeps **multiple versions** of each row. A write doesn't overwrite in place; it creates a **new version** stamped with the writer's transaction ID, leaving the old one for transactions that started earlier. Each transaction reads from a **snapshot**: it sees only versions committed before it began. So **readers never block writers and writers never block readers** — only writer-vs-writer conflicts on the same row need to wait.",
      "In PostgreSQL each row version has `xmin` (the creating transaction) and `xmax` (the deleting/updating one); visibility is decided by comparing them against the snapshot. Old versions that no active snapshot can see are *dead* and must be reclaimed — by **VACUUM** in PostgreSQL, or **purge** of the undo log in MySQL/InnoDB and Oracle. Long-running transactions pin old versions, causing **bloat**.",
      "MVCC is how Repeatable Read / snapshot isolation (lesson 50) is implemented cheaply, and why consistent backups and analytics queries can run beside OLTP traffic. Trade-offs: extra storage, vacuum/purge overhead, and **write skew** possible under snapshot isolation unless you use Serializable.",
    ],
    steps: [
      { t: 'Begin → take a snapshot', d: 'Remember which transactions are committed right now.' },
      { t: 'Write creates a new version', d: 'The old version remains for older snapshots.' },
      { t: 'Reads pick the visible version', d: 'Newest version committed before my snapshot.' },
      { t: 'Vacuum dead versions', d: 'Reclaim versions no snapshot can see.' },
    ],
    tryIt: ['Start a reader, then run two writer updates: the reader still sees the old value.', 'Start a new reader: it sees the latest.', 'Press Vacuum: dead versions held by the old reader can’t be removed — bloat.', 'Tick “Locking (no MVCC)”: the writer now blocks while a reader is open.'],
    terms: [{ t: 'Snapshot', d: 'A consistent view of committed data at a point in time.' }, { t: 'xmin / xmax', d: 'PostgreSQL’s creating and expiring transaction IDs per row version.' }, { t: 'Vacuum', d: 'Cleanup of row versions invisible to everyone.' }],
    use: ['Mixed OLTP + reporting workloads.', 'Understanding why long transactions hurt.', 'Consistent backups and exports.'],
    watch: ['Long-running transactions cause table bloat.', 'Snapshot isolation allows write skew.', 'Heavy update workloads need autovacuum tuning.'],
    code: { title: 'PostgreSQL: peeking at row versions', lang: 'sql', src: `-- hidden system columns show which transaction created / expired each version
SELECT xmin, xmax, id, balance FROM accounts WHERE id = 1;

-- session A (reader)                      -- session B (writer)
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id=1;    -- 100
                                            UPDATE accounts SET balance = 70 WHERE id=1; COMMIT;
SELECT balance FROM accounts WHERE id=1;    -- still 100: A reads its snapshot, nobody blocked
COMMIT;

-- find dead tuples waiting for cleanup
SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 5;
VACUUM (VERBOSE) accounts;` },
    real: 'PostgreSQL, Oracle, MySQL InnoDB, CockroachDB and Spanner all use MVCC; Uber famously cited PostgreSQL’s write amplification (new tuple per update) in its move to MySQL.',
    quiz: { q: 'In an MVCC database, a long report transaction is running while rows are updated. What is the effect on writers?', options: ['They block until the report finishes', 'They proceed and create new row versions; the report keeps seeing its snapshot', 'They are rejected', 'They overwrite the report’s data'], answer: 1, why: 'MVCC lets readers use old versions while writers create new ones, so neither blocks the other.' },
  },
  {
    id: 'cache-invalidation', n: 64, cat: 'scale', icon: '🧹', title: 'Cache invalidation',
    tagline: 'One of the two hard things in computer science.',
    problem: "A product price changes in the database, but the cache still serves the old price for an hour. Or you delete the cache key and a concurrent reader immediately re-caches the *old* value. Users see stale or wrong data and nobody can reproduce it.",
    idea: [
      "Caching (lesson 6) trades freshness for speed, so you need a policy for when cached data is no longer valid. The simplest is a **TTL**: entries expire after N seconds — easy and self-healing, but data is stale for up to N seconds. For data that must be fresher you **invalidate on write**: after updating the database, delete (or overwrite) the cache key so the next read repopulates it. **Write-through** updates cache and database together; **write-behind** batches DB writes later (risking loss).",
      "Subtle races lurk. In **cache-aside**, a slow reader can read the old value from the DB, then an update + invalidation happens, *then* the reader writes the old value into the cache — stale until the TTL. Mitigate with **short TTLs as a safety net**, **versioned keys** (`product:7:v12`), delete-after-write plus a delayed second delete, or **CDC-driven invalidation** (lesson 61) that follows the database log.",
      "Practical rules: always set a TTL; cache immutable things aggressively; use **versioned/fingerprinted URLs** for CDN assets (lesson 5); keep invalidation logic in one place; and accept that some data can be slightly stale — decide *how* stale per data type (prices: seconds; blog posts: hours).",
    ],
    steps: [
      { t: 'Choose freshness per data', d: 'Seconds for prices, hours for blog posts.' },
      { t: 'Pick a strategy', d: 'TTL, invalidate on write, or write-through.' },
      { t: 'Close the races', d: 'Versioned keys, delayed delete, CDC.' },
      { t: 'Keep a TTL backstop', d: 'Even “perfect” invalidation has bugs.' },
    ],
    tryIt: ['TTL-only: update the price and keep reading — stale until expiry.', 'Switch to “Invalidate on write”: next read is fresh.', 'Tick “Slow reader races the invalidation”, update, then read: stale value re-cached!', 'Shorten the TTL to limit how long the damage lasts.'],
    terms: [{ t: 'Cache-aside', d: 'App reads cache, falls back to DB, then fills the cache.' }, { t: 'Write-through', d: 'Writes go to cache and DB together.' }, { t: 'Versioned key', d: 'A key containing a version so old entries are never read.' }],
    use: ['Any read-heavy data served from Redis/CDN/browser caches.', 'Prices, profiles, catalogue data.', 'Static assets with fingerprinted filenames.'],
    watch: ['No TTL: stale data forever after one missed invalidation.', 'Invalidate-then-refill race.', 'Invalidating many keys at once causes a stampede (lesson 65).'],
    code: { title: 'Cache-aside with invalidate-on-write and TTL backstop', lang: 'js', src: `async function getProduct(id) {
  const key = 'product:' + id;
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);
  const row = await db.products.find(id);
  await redis.set(key, JSON.stringify(row), { EX: 300 });     // TTL = safety net
  return row;
}

async function updateProduct(id, patch) {
  await db.products.update(id, patch);       // 1) write the source of truth
  await redis.del('product:' + id);          // 2) THEN invalidate (never the other way round)
  setTimeout(() => redis.del('product:' + id), 500);   // 3) delayed double-delete closes the race window
}` },
    real: 'Phil Karlton’s quip (“two hard things: cache invalidation and naming things”) is famous; Facebook’s “Scaling Memcache” paper details lease tokens to avoid stale sets and stampedes, and CDNs offer purge APIs and surrogate keys.',
    quiz: { q: 'Which ordering is correct for cache-aside updates?', options: ['Delete the cache key, then update the database', 'Update the database, then delete the cache key', 'Update only the cache', 'Do both at once with no ordering'], answer: 1, why: 'Deleting first lets a reader repopulate the cache from the not-yet-updated database; update-then-invalidate narrows the stale window.' },
  },
  {
    id: 'cache-stampede', n: 65, cat: 'scale', icon: '🐘', title: 'Cache stampede',
    tagline: 'A hot key expires and every request hits the database at once.',
    problem: "A popular page is cached for 60 seconds with 10,000 requests per second. At the instant it expires, thousands of requests all miss, all recompute the same expensive query and flatten the database — which makes the recompute even slower.",
    idea: [
      "A **cache stampede** (a.k.a. *dog-piling* or *thundering herd*) happens when many requests simultaneously find a hot entry missing and all go to the origin to rebuild it. It's worst when the recompute is slow or when **many keys share the same TTL** and expire together (after a deploy or cache flush).",
      "Defences: **request coalescing / single-flight** — one request recomputes while the rest wait for its result (a per-key lock, or lease token). **TTL jitter** — add a random ±10–20% to expirations so keys don't expire in lockstep. **Stale-while-revalidate** — serve the stale value while one background refresh runs. **Probabilistic early refresh** (XFetch) — refresh *before* expiry with increasing probability. **Pre-warming** hot keys and **negative caching** of misses (lesson 34) help too.",
      "Measure it: a repeating spike in database QPS at fixed intervals is the signature. Pair these with rate limiting (lesson 7) and circuit breakers (lesson 17) on the origin as a last line of defence.",
    ],
    steps: [
      { t: 'Hot key expires', d: 'The next request finds it missing.' },
      { t: 'Elect one rebuilder', d: 'Lock / single-flight, or serve stale.' },
      { t: 'Others wait or use stale', d: 'No duplicate expensive queries.' },
      { t: 'Spread expirations', d: 'Jitter TTLs so they never align.' },
    ],
    tryIt: ['Strategy “None”: watch DB queries/s spike above capacity each time keys expire.', 'Pick “Single-flight lock”: spikes shrink to ~1 query per key.', 'Pick “Jitter + stale-while-revalidate”: expirations spread out.', 'Raise traffic and recompute time to stress each strategy.'],
    terms: [{ t: 'Single-flight', d: 'Collapse concurrent identical requests into one.' }, { t: 'TTL jitter', d: 'Random variation in expiry times.' }, { t: 'Stale-while-revalidate', d: 'Serve old data while refreshing in the background.' }],
    use: ['Hot keys with expensive recomputation.', 'After deploys or cache flushes (cold start).', 'Homepages, leaderboards, aggregates.'],
    watch: ['Locks without timeouts can stall requests forever.', 'Identical TTLs across keys expire together.', 'Cold caches after restart: pre-warm.'],
    code: { title: 'Single-flight + jittered TTL in Node', lang: 'js', src: `const inflight = new Map();

async function getCached(key, compute, ttl = 60) {
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);

  if (inflight.has(key)) return inflight.get(key);           // coalesce concurrent callers in this process
  const p = (async () => {
    const value = await compute();                           // only ONE caller does the expensive work
    const jitter = 1 + (Math.random() * 0.2 - 0.1);          // +/-10%
    await redis.set(key, JSON.stringify(value), { EX: Math.round(ttl * jitter) });
    return value;
  })().finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}` },
    real: 'Facebook’s memcache leases, Instagram’s and Twitter’s hot-key handling, Varnish’s request coalescing and HTTP’s `stale-while-revalidate` directive all exist to defeat stampedes.',
    quiz: { q: 'Which change most directly prevents thousands of keys from expiring at the same moment?', options: ['Longer TTL for every key', 'Adding random jitter to each key’s TTL', 'Disabling the cache', 'Using bigger keys'], answer: 1, why: 'Randomising expiry staggers recomputation so load on the origin is spread out.' },
  },
  {
    id: 'n-plus-one', n: 66, cat: 'database', icon: '🐌', title: 'The N+1 query problem',
    tagline: 'One query for the list, then one more for every item.',
    problem: "A page lists 50 posts with their authors. The ORM runs 1 query for the posts and then 50 separate queries for each author. It's fast on your laptop with 5 rows and painfully slow in production with a network hop per query.",
    idea: [
      "The **N+1 problem** occurs when code fetches a list (1 query) and then, in a loop, triggers a query per row for related data (N queries). Each query pays a **network round trip** plus planning/parsing overhead, so latency scales linearly with the list size and hammers the database with chatty traffic. ORMs with **lazy loading** (Hibernate, ActiveRecord, Django, Sequelize) hide it behind innocent property access: `post.author.name`.",
      "Fixes: **JOIN / eager loading** (`JOIN FETCH`, `includes`, `select_related`) to fetch everything in one query; **batching** with `WHERE id IN (…)` (two queries total); or a **DataLoader** that collects the keys requested in one tick and issues a single batched query (essential in GraphQL resolvers). Choose join for small to-one relations, batching for large or to-many ones (to avoid row explosion).",
      "Detect it by counting queries per request in tests (assert a maximum), enabling slow-query and query-count logs, using APM traces that show repeated identical statements (lesson 28), or tools like Bullet (Rails) and `django-debug-toolbar`. Also paginate (lesson 13) so N stays bounded.",
    ],
    steps: [
      { t: 'Spot the loop', d: 'A query or lazy-load inside a loop over results.' },
      { t: 'Count the queries', d: 'Log queries per request; 1 + N is the signature.' },
      { t: 'Batch or join', d: 'IN (…), JOIN FETCH or a DataLoader.' },
      { t: 'Guard with tests', d: 'Assert maximum query counts for hot endpoints.' },
    ],
    tryIt: ['Strategy “N+1” with 50 posts: count the queries and total time.', 'Switch to “JOIN” then “Batch IN”: 1–2 queries.', 'Raise posts to 200 and the per-query latency to 5 ms.', 'See how the gap grows with list size and network latency.'],
    terms: [{ t: 'Lazy loading', d: 'Related data is fetched on first access.' }, { t: 'Eager loading', d: 'Related data is fetched up front with the parent.' }, { t: 'DataLoader', d: 'Batches and caches loads within a single tick.' }],
    use: ['Any list view with related entities.', 'GraphQL resolvers and ORMs.', 'APIs returning nested resources.'],
    watch: ['Joining several to-many relations multiplies rows.', 'Over-fetching columns you don’t need.', 'Hidden lazy loads in templates and serializers.'],
    code: { title: 'Fix N+1: batch with IN, or JOIN', lang: 'js', src: `// N+1 (bad): 1 + N queries
const posts = await db.query('SELECT * FROM posts LIMIT 50');
for (const p of posts) p.author = await db.query('SELECT * FROM users WHERE id = $1', [p.author_id]);

// Batched (good): 2 queries
const authorIds = [...new Set(posts.map((p) => p.author_id))];
const authors = await db.query('SELECT * FROM users WHERE id = ANY($1)', [authorIds]);
const byId = new Map(authors.map((a) => [a.id, a]));
posts.forEach((p) => { p.author = byId.get(p.author_id); });

// or one JOIN
// SELECT p.*, u.name AS author_name FROM posts p JOIN users u ON u.id = p.author_id LIMIT 50;` },
    real: 'Rails’ `includes`/Bullet, Django’s `select_related`/`prefetch_related`, Hibernate’s `JOIN FETCH`, and Facebook’s DataLoader for GraphQL exist specifically to eliminate N+1 queries.',
    quiz: { q: 'A list endpoint returns 100 rows and issues 101 queries. The quickest typical fix is to:', options: ['Add more RAM', 'Fetch related rows in bulk with a JOIN or a single `IN (…)` query', 'Use a bigger page size', 'Disable the ORM cache'], answer: 1, why: 'Replacing N per-row queries with one batched or joined query removes N network round trips.' },
  },
  {
    id: 'pub-sub', n: 67, cat: 'architecture', icon: '📣', title: 'Publish–subscribe pattern',
    tagline: 'Publishers announce; any number of subscribers listen — without knowing each other.',
    problem: "When an order is placed, Orders calls Email, Inventory, Analytics, Fraud and Loyalty directly. Adding a sixth consumer means changing and redeploying Orders, and if Loyalty is slow, order placement is slow too.",
    idea: [
      "In **publish–subscribe** a producer publishes messages to a **topic** (or channel) on a broker; every **subscription** to that topic receives its own copy. Publishers don't know who listens, and subscribers don't know who published. This **decouples** services in time, space and implementation: add a new subscriber with zero changes to the publisher, and a slow subscriber doesn't slow the producer.",
      "Contrast with a **work queue** (lesson 8) where each message goes to **one** of several competing consumers for load sharing. Real systems combine both: a topic fans out to several *subscriptions* (one per service), and each subscription is a queue shared by that service's instances — Kafka **consumer groups**, SNS→SQS fan-out, Google Pub/Sub, RabbitMQ topic exchanges.",
      "Mind the details: delivery guarantees (lesson 68), ordering (usually per key/partition only), **schema contracts** for events, **idempotent consumers**, replay/retention (Kafka keeps messages; Redis pub/sub does not), and the loss of the call stack — a failure in a subscriber is no longer visible to the publisher, so you need monitoring, DLQs (lesson 56) and tracing (lesson 28).",
    ],
    steps: [
      { t: 'Publish to a topic', d: 'The producer emits “OrderPlaced” once.' },
      { t: 'Broker fans out', d: 'Each subscription gets a copy.' },
      { t: 'Consumers process independently', d: 'At their own pace, with their own retries.' },
      { t: 'Evolve freely', d: 'Subscribers come and go; the publisher is unchanged.' },
    ],
    tryIt: ['Publish 3 events in “Pub/Sub fan-out”: every subscriber gets all 3.', 'Switch to “Work queue”: the same events are split among workers.', 'Press “Add Fraud subscriber” and publish: no publisher change needed.', 'Take a subscriber offline, publish, bring it back: it catches up from its backlog.'],
    terms: [{ t: 'Topic', d: 'A named stream that publishers write to.' }, { t: 'Subscription', d: 'A consumer’s own view/cursor on a topic.' }, { t: 'Consumer group', d: 'Instances sharing one subscription’s work.' }],
    use: ['Notifying many services about one business event.', 'Integrating teams without tight coupling.', 'Activity feeds, notifications, analytics pipelines.'],
    watch: ['Hidden coupling via event schemas.', 'No ordering guarantee across partitions.', 'Redis pub/sub drops messages for offline subscribers.'],
    code: { title: 'Fan-out with Kafka consumer groups', lang: 'js', src: `// Publisher: knows nothing about consumers
await producer.send({ topic: 'orders.placed', messages: [{ key: String(order.id), value: JSON.stringify(order) }] });

// Each service uses its OWN groupId => each gets every message
const email = kafka.consumer({ groupId: 'email-service' });
const loyalty = kafka.consumer({ groupId: 'loyalty-service' });   // add later, no publisher change
for (const c of [email, loyalty]) {
  await c.subscribe({ topic: 'orders.placed' });
  await c.run({ eachMessage: async ({ message }) => handle(JSON.parse(message.value)) });
}
// Instances sharing the same groupId SPLIT the work (competing consumers).` },
    real: 'Google Cloud Pub/Sub, AWS SNS + SQS, Apache Kafka, RabbitMQ and NATS provide the pattern; in-process event emitters and browser DOM events are the same idea at small scale.',
    quiz: { q: 'You add a new service that must react to every order. In pub/sub, what changes in the publisher?', options: ['It must call the new service', 'Nothing — the new service subscribes to the topic', 'It must restart the broker', 'It must batch messages'], answer: 1, why: 'Pub/sub decouples producers from consumers; a new subscription simply starts receiving the topic’s messages.' },
  },
  {
    id: 'delivery-semantics', n: 68, cat: 'architecture', icon: '✉️', title: 'Message delivery semantics',
    tagline: 'At-most-once, at-least-once, exactly-once — what each really promises.',
    problem: "A payment message was sent. The acknowledgement got lost. Should the producer resend and risk charging twice, or give up and risk never charging? The network can't tell you whether the first attempt arrived.",
    idea: [
      "Over an unreliable network a sender can't distinguish “message lost” from “ack lost”, so systems pick a guarantee. **At-most-once:** send once, never retry — messages may be **lost**, never duplicated (fire-and-forget, metrics, UDP). **At-least-once:** retry until acknowledged — never lost, but may be **duplicated** (the default in SQS, RabbitMQ, Kafka consumers with manual commits). **Exactly-once delivery** is impossible in general (two generals problem).",
      "What *is* achievable is **exactly-once processing (effects)**: at-least-once delivery + an **idempotent consumer** (lesson 25) that deduplicates by a message ID or applies naturally idempotent updates. Kafka's “exactly-once semantics” combines idempotent producers, transactions and atomic offset commits within Kafka; once you touch an external side effect (an email, a card charge) you still need idempotency keys.",
      "Be deliberate about **when to acknowledge**: ack *after* processing (at-least-once, safe) rather than before (at-most-once). Pair with the outbox (lesson 60) on the producer side, DLQs (lesson 56) for poison messages and ordering keys when sequence matters. Default to **at-least-once + idempotency**.",
    ],
    steps: [
      { t: 'Producer sends', d: 'The message may be lost on the way.' },
      { t: 'Consumer processes', d: 'Then acknowledges (or the ack is lost).' },
      { t: 'Retry policy decides', d: 'None → at-most-once. Retry → at-least-once.' },
      { t: 'Deduplicate', d: 'Idempotent handling turns duplicates into one effect.' },
    ],
    tryIt: ['At-most-once with 20% loss: messages vanish.', 'At-least-once: nothing lost, but duplicates appear.', 'Tick “Idempotent consumer”: duplicates have no extra effect.', 'Raise the loss rate and compare the three columns.'],
    terms: [{ t: 'Ack', d: 'Acknowledgement that a message was processed.' }, { t: 'Deduplication', d: 'Ignoring a message whose ID was already handled.' }, { t: 'Two generals problem', d: 'Why certainty over an unreliable channel is impossible.' }],
    use: ['Choosing queue/stream consumer settings.', 'Payments, orders and anything with side effects.', 'Metrics/logging (at-most-once is fine).'],
    watch: ['Acking before processing loses messages on crash.', 'Assuming “exactly-once” covers external side effects.', 'Dedup stores growing without bounds (use TTL).'],
    code: { title: 'At-least-once consumer with idempotent processing', lang: 'js', src: `await consumer.run({
  autoCommit: false,
  eachMessage: async ({ topic, partition, message }) => {
    const id = message.headers.eventId.toString();
    await db.tx(async (t) => {
      const fresh = await t.result('INSERT INTO processed(id) VALUES($1) ON CONFLICT DO NOTHING', [id]);
      if (fresh.rowCount === 0) return;                 // duplicate: already handled, skip
      await applyBusinessLogic(t, JSON.parse(message.value));   // effect + dedupe record commit together
    });
    await consumer.commitOffsets([{ topic, partition, offset: String(Number(message.offset) + 1) }]); // ack AFTER success
  },
});` },
    real: 'AWS SQS standard queues are at-least-once (FIFO queues dedupe within a window); Kafka offers idempotent producers and transactions; Stripe’s idempotency keys make payment retries safe.',
    quiz: { q: 'Which combination gives exactly-once *effects* on an unreliable network?', options: ['At-most-once delivery', 'At-least-once delivery plus an idempotent consumer', 'No acknowledgements', 'Sending faster'], answer: 1, why: 'Retries guarantee delivery; deduplication ensures duplicates don’t repeat the side effect.' },
  },
];
